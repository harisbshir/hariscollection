import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { PRODUCTS as DEFAULT_PRODUCTS, SITE_CONFIG as DEFAULT_SITE_CONFIG } from '../siteConfig';
import { Product } from '../types/store';

export type SiteConfigType = typeof DEFAULT_SITE_CONFIG;

const OWNER_ADMIN_EMAIL = 'mahrharisbashir@gmail.com';

interface SiteOverridesResponse {
  config?: Partial<SiteConfigType>;
  products?: Product[];
  updatedAt?: string;
}

interface CloudStorefrontDoc {
  brand?: Partial<SiteConfigType['brand']>;
  colors?: Partial<SiteConfigType['colors']>;
  text?: Partial<SiteConfigType['text']>;
  media?: Partial<SiteConfigType['media']>;
  products?: Product[];
}

interface SiteConfigContextValue {
  siteConfig: SiteConfigType;
  products: Product[];
  hasServerOverrides: boolean;
  cloudSynced: boolean;
  lastUpdatedAt: string | null;
  saveOverrides: (
    adminToken: string,
    nextConfig: SiteConfigType,
    nextProducts: Product[]
  ) => Promise<{ cloudSaved: boolean }>;
  syncCurrentToCloud: (
    nextConfig?: SiteConfigType,
    nextProducts?: Product[]
  ) => Promise<void>;
  resetOverrides: (adminToken: string) => Promise<void>;
  refreshFromServer: () => Promise<void>;
}

const SiteConfigContext = createContext<SiteConfigContextValue | null>(null);

function mergeConfig(base: SiteConfigType, override?: Partial<SiteConfigType>): SiteConfigType {
  if (!override) return base;
  return {
    brand: { ...base.brand, ...(override.brand || {}) },
    colors: { ...base.colors, ...(override.colors || {}) },
    text: {
      nav: { ...base.text.nav, ...(override.text?.nav || {}) },
      hero: { ...base.text.hero, ...(override.text?.hero || {}) },
      home: {
        ...base.text.home,
        ...(override.text?.home || {}),
        categoryEditionLabels: {
          ...base.text.home.categoryEditionLabels,
          ...(override.text?.home?.categoryEditionLabels || {}),
        },
      },
      productPage: { ...base.text.productPage, ...(override.text?.productPage || {}) },
      bag: { ...base.text.bag, ...(override.text?.bag || {}) },
      footer: { ...base.text.footer, ...(override.text?.footer || {}) },
    },
    media: {
      ...base.media,
      ...(override.media || {}),
      categoryBanners: {
        ...base.media.categoryBanners,
        ...(override.media?.categoryBanners || {}),
      },
      departmentBanners: {
        ...base.media.departmentBanners,
        ...(override.media?.departmentBanners || {}),
      },
    },
  };
}

export function isVerifiedCloudOwner(): boolean {
  const user = auth.currentUser;
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === OWNER_ADMIN_EMAIL
  );
}

export const SiteConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [siteConfig, setSiteConfig] = useState<SiteConfigType>(DEFAULT_SITE_CONFIG);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [hasServerOverrides, setHasServerOverrides] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);

  const applyResponse = useCallback((data: SiteOverridesResponse, fromCloud = false) => {
    const mergedCfg = mergeConfig(DEFAULT_SITE_CONFIG, data.config);
    const hasCustomProducts = Array.isArray(data.products) && data.products.length > 0;
    setSiteConfig(mergedCfg);
    setProducts(hasCustomProducts ? (data.products as Product[]) : DEFAULT_PRODUCTS);
    setHasServerOverrides(Boolean(data.config || hasCustomProducts));
    if (fromCloud) setCloudSynced(true);
    if (typeof data.updatedAt === 'string') setLastUpdatedAt(data.updatedAt);
  }, []);

  const refreshFromServer = useCallback(async () => {
    try {
      const res = await fetch('/api/site-config');
      if (!res.ok) return;
      const data = (await res.json()) as SiteOverridesResponse;
      if (data.config || (Array.isArray(data.products) && data.products.length > 0)) {
        applyResponse(data, false);
      }
    } catch {
      // Keep built-in defaults if offline or server restarting
    }
  }, [applyResponse]);

  // 1. Live Firestore listener shared across BOTH Development URL and Shared App URL
  useEffect(() => {
    let cloudHasDoc = false;
    const liveRef = doc(db, 'storefront', 'live');

    const unsubscribe = onSnapshot(
      liveRef,
      (snap) => {
        if (snap.exists()) {
          cloudHasDoc = true;
          const data = snap.data() as CloudStorefrontDoc;
          applyResponse(
            {
              config: {
                brand: data.brand as SiteConfigType['brand'],
                colors: data.colors as SiteConfigType['colors'],
                text: data.text as SiteConfigType['text'],
                media: data.media as SiteConfigType['media'],
              },
              products: data.products,
            },
            true
          );
        } else {
          cloudHasDoc = false;
          setCloudSynced(false);
          refreshFromServer();
        }
      },
      () => {
        if (!cloudHasDoc) {
          refreshFromServer();
        }
      }
    );

    return () => unsubscribe();
  }, [applyResponse, refreshFromServer]);

  // Sync live CSS theme variables and SEO title whenever siteConfig changes
  useEffect(() => {
    const root = document.documentElement.style;
    const c = siteConfig.colors;
    root.setProperty('--har-bg', c.pageBackground);
    root.setProperty('--har-surface', c.surfaceWarm);
    root.setProperty('--har-soft', c.surfaceSoft);
    root.setProperty('--har-card', c.surfaceCard);
    root.setProperty('--har-accent', c.primaryAccent);
    root.setProperty('--har-accent-dark', c.primaryDark);
    root.setProperty('--har-ink', c.inkPrimary);
    root.setProperty('--har-muted', c.inkMuted);
    root.setProperty('--har-border', c.borderColor);
    root.setProperty('--har-logo-accent', c.logoAccent);
    root.setProperty('--har-footer-bg', c.footerBackground);
    root.setProperty('--har-button-text', c.buttonText);

    document.title = siteConfig.brand.seoTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', siteConfig.brand.seoDescription);
    }
  }, [siteConfig]);

  const syncCurrentToCloud = useCallback(
    async (nextConfig?: SiteConfigType, nextProducts?: Product[]) => {
      if (!isVerifiedCloudOwner()) {
        throw new Error(`Sign in with ${OWNER_ADMIN_EMAIL} to sync live across Shared URL.`);
      }
      const cfg = nextConfig || siteConfig;
      const prods = (nextProducts || products).slice(0, 150);

      try {
        await setDoc(doc(db, 'storefront', 'live'), {
          brand: cfg.brand,
          colors: cfg.colors,
          text: cfg.text,
          media: cfg.media,
          products: prods,
          updatedBy: auth.currentUser?.email || OWNER_ADMIN_EMAIL,
          updatedAt: serverTimestamp(),
        });
        setCloudSynced(true);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'storefront/live');
      }
    },
    [siteConfig, products]
  );

  const saveOverrides = useCallback(
    async (adminToken: string, nextConfig: SiteConfigType, nextProducts: Product[]) => {
      const res = await fetch('/api/admin/site-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          config: nextConfig,
          products: nextProducts,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Failed to save changes.');
      }
      applyResponse(payload as SiteOverridesResponse, false);

      let cloudSaved = false;
      if (isVerifiedCloudOwner()) {
        const sanitizedCfg = mergeConfig(DEFAULT_SITE_CONFIG, payload.config);
        const sanitizedProds = Array.isArray(payload.products) ? payload.products : nextProducts;
        await syncCurrentToCloud(sanitizedCfg, sanitizedProds);
        cloudSaved = true;
      }
      return { cloudSaved };
    },
    [applyResponse, syncCurrentToCloud]
  );

  const resetOverrides = useCallback(async (adminToken: string) => {
    const res = await fetch('/api/admin/site-config', {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      throw new Error(payload?.error || 'Failed to reset storefront.');
    }

    if (isVerifiedCloudOwner()) {
      try {
        await deleteDoc(doc(db, 'storefront', 'live'));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, 'storefront/live');
      }
    }

    setSiteConfig(DEFAULT_SITE_CONFIG);
    setProducts(DEFAULT_PRODUCTS);
    setHasServerOverrides(false);
    setCloudSynced(false);
    setLastUpdatedAt(null);
  }, []);

  return (
    <SiteConfigContext.Provider
      value={{
        siteConfig,
        products,
        hasServerOverrides,
        cloudSynced,
        lastUpdatedAt,
        saveOverrides,
        syncCurrentToCloud,
        resetOverrides,
        refreshFromServer,
      }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
};

export function useSiteConfig(): SiteConfigContextValue {
  const ctx = useContext(SiteConfigContext);
  if (!ctx) {
    throw new Error('useSiteConfig must be used inside SiteConfigProvider');
  }
  return ctx;
}
