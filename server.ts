import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

dotenv.config();

const IS_PROD = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
const PORT = IS_PROD ? Number(process.env.PORT) || 3000 : 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');
const SITE_OVERRIDES_FILE = path.join(DATA_DIR, 'site-overrides.json');
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

// Signed Bearer token secret from env or per-process random 256-bit fallback
const rawSecret = process.env.ADMIN_SESSION_SECRET?.trim();
const SESSION_SECRET: Buffer = rawSecret
  ? crypto.createHash('sha256').update(rawSecret).digest()
  : crypto.randomBytes(32);

interface StoredAdminAuth {
  username: string;
  salt: string;
  hash: string;
  claimedAt: string;
}

interface AdminTokenPayload {
  sub: string;
  role: 'admin';
  exp: number;
}

interface StoreOverridesPayload {
  config?: Record<string, unknown>;
  products?: unknown[];
  updatedAt?: string;
}

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const envUser = process.env.ADMIN_USERNAME?.trim();
  const envPass = process.env.ADMIN_PASSWORD;
  if (envUser && envPass && envPass.length > 0) {
    return { username: envUser, password: envPass };
  }
  return null;
}

function readStoredAdminAuth(): StoredAdminAuth | null {
  if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
  try {
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAdminAuth>;
    if (
      typeof parsed.username === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string'
    ) {
      return parsed as StoredAdminAuth;
    }
    return null;
  } catch {
    return null;
  }
}

function sha256TimingEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyScryptPassword(password: string, stored: StoredAdminAuth): boolean {
  const { hash } = hashPassword(password, stored.salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(stored.hash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signAdminToken(username: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payloadObj: AdminTokenPayload = { sub: username, role: 'admin', exp: expiresAt };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return { token: `${payloadB64}.${sig}`, expiresAt };
}

function verifyAdminToken(token: string): AdminTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as AdminTokenPayload;
    if (
      decoded.role !== 'admin' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp < Date.now()
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authorization required.' });
    return;
  }
  const token = header.slice(7).trim();
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  next();
}

function isSafeMediaUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 600) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(value.trim());
}

function cleanString(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  return value.trim().slice(0, maxLen);
}

function sanitizeOverrides(rawBody: unknown): StoreOverridesPayload {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    throw new Error('Invalid storefront payload.');
  }

  const body = rawBody as Record<string, unknown>;
  const result: StoreOverridesPayload = {
    updatedAt: new Date().toISOString(),
  };

  if (body.config && typeof body.config === 'object' && !Array.isArray(body.config)) {
    const rawCfg = body.config as Record<string, unknown>;
    const cleanCfg: Record<string, unknown> = {};

    if (rawCfg.brand && typeof rawCfg.brand === 'object' && !Array.isArray(rawCfg.brand)) {
      const b = rawCfg.brand as Record<string, unknown>;
      cleanCfg.brand = {
        ...(cleanString(b.name, 40) !== null ? { name: cleanString(b.name, 40) } : {}),
        ...(cleanString(b.collectionSubtitle, 80) !== null
          ? { collectionSubtitle: cleanString(b.collectionSubtitle, 80) }
          : {}),
        ...(cleanString(b.seoTitle, 100) !== null ? { seoTitle: cleanString(b.seoTitle, 100) } : {}),
        ...(cleanString(b.seoDescription, 240) !== null
          ? { seoDescription: cleanString(b.seoDescription, 240) }
          : {}),
        ...(cleanString(b.copyrightText, 80) !== null
          ? { copyrightText: cleanString(b.copyrightText, 80) }
          : {}),
      };
    }

    if (rawCfg.colors && typeof rawCfg.colors === 'object' && !Array.isArray(rawCfg.colors)) {
      const c = rawCfg.colors as Record<string, unknown>;
      const colorKeys = [
        'pageBackground',
        'surfaceWarm',
        'surfaceSoft',
        'surfaceCard',
        'primaryAccent',
        'primaryDark',
        'inkPrimary',
        'inkMuted',
        'borderColor',
        'logoAccent',
        'footerBackground',
        'buttonText',
      ];
      const cleanColors: Record<string, string> = {};
      for (const k of colorKeys) {
        if (isHexColor(c[k])) {
          cleanColors[k] = (c[k] as string).trim();
        }
      }
      if (Object.keys(cleanColors).length > 0) {
        cleanCfg.colors = cleanColors;
      }
    }

    if (rawCfg.media && typeof rawCfg.media === 'object' && !Array.isArray(rawCfg.media)) {
      const m = rawCfg.media as Record<string, unknown>;
      const cleanMedia: Record<string, unknown> = {};
      if (isSafeMediaUrl(m.heroVideo)) cleanMedia.heroVideo = m.heroVideo.trim();
      if (isSafeMediaUrl(m.heroPoster)) cleanMedia.heroPoster = m.heroPoster.trim();
      if (isSafeMediaUrl(m.profileAuthBanner)) {
        cleanMedia.profileAuthBanner = m.profileAuthBanner.trim();
      }
      if (
        m.categoryBanners &&
        typeof m.categoryBanners === 'object' &&
        !Array.isArray(m.categoryBanners)
      ) {
        const cb = m.categoryBanners as Record<string, unknown>;
        const cleanCb: Record<string, string> = {};
        for (const cat of ['Jackets', 'Shirts', 'Pants', 'Boots']) {
          if (isSafeMediaUrl(cb[cat])) cleanCb[cat] = (cb[cat] as string).trim();
        }
        if (Object.keys(cleanCb).length > 0) cleanMedia.categoryBanners = cleanCb;
      }
      if (
        m.departmentBanners &&
        typeof m.departmentBanners === 'object' &&
        !Array.isArray(m.departmentBanners)
      ) {
        const db = m.departmentBanners as Record<string, unknown>;
        const cleanDb: Record<string, string> = {};
        for (const dept of ['Men', 'Women']) {
          if (isSafeMediaUrl(db[dept])) cleanDb[dept] = (db[dept] as string).trim();
        }
        if (Object.keys(cleanDb).length > 0) cleanMedia.departmentBanners = cleanDb;
      }
      if (Object.keys(cleanMedia).length > 0) {
        cleanCfg.media = cleanMedia;
      }
    }

    if (rawCfg.text && typeof rawCfg.text === 'object' && !Array.isArray(rawCfg.text)) {
      const t = rawCfg.text as Record<string, unknown>;
      const cleanText: Record<string, unknown> = {};

      if (t.nav && typeof t.nav === 'object') {
        const n = t.nav as Record<string, unknown>;
        const out: Record<string, string> = {};
        for (const k of ['home', 'jackets', 'shirts', 'pants', 'boots', 'profile', 'bag']) {
          const val = cleanString(n[k], 32);
          if (val !== null) out[k] = val;
        }
        if (Object.keys(out).length > 0) cleanText.nav = out;
      }

      if (t.hero && typeof t.hero === 'object') {
        const h = t.hero as Record<string, unknown>;
        const out: Record<string, string> = {};
        for (const k of ['shopWomenButton', 'shopMenButton']) {
          const val = cleanString(h[k], 40);
          if (val !== null) out[k] = val;
        }
        if (Object.keys(out).length > 0) cleanText.hero = out;
      }

      if (t.home && typeof t.home === 'object') {
        const hm = t.home as Record<string, unknown>;
        const out: Record<string, unknown> = {};
        for (const k of [
          'bestProductsHeading',
          'filterAll',
          'filterWomen',
          'filterMen',
          'searchPlaceholder',
          'savedButton',
          'emptySearchMessage',
          'categoryCtaLabel',
        ]) {
          const val = cleanString(hm[k], 80);
          if (val !== null) out[k] = val;
        }
        if (hm.categoryEditionLabels && typeof hm.categoryEditionLabels === 'object') {
          const lbl = hm.categoryEditionLabels as Record<string, unknown>;
          const cleanLbl: Record<string, string> = {};
          for (const cat of ['Jackets', 'Shirts', 'Pants', 'Boots']) {
            const val = cleanString(lbl[cat], 48);
            if (val !== null) cleanLbl[cat] = val;
          }
          if (Object.keys(cleanLbl).length > 0) out.categoryEditionLabels = cleanLbl;
        }
        if (Object.keys(out).length > 0) cleanText.home = out;
      }

      if (t.productPage && typeof t.productPage === 'object') {
        const pp = t.productPage as Record<string, unknown>;
        const out: Record<string, string> = {};
        for (const k of [
          'backButton',
          'selectColorLabel',
          'sizeLabel',
          'quantityLabel',
          'addToBagButton',
          'addedFeedback',
          'freeDeliveryText',
          'returnsText',
          'materialHeading',
          'fitCareHeading',
          'moreInPrefix',
          'viewAllButton',
        ]) {
          const val = cleanString(pp[k], 80);
          if (val !== null) out[k] = val;
        }
        if (Object.keys(out).length > 0) cleanText.productPage = out;
      }

      if (t.bag && typeof t.bag === 'object') {
        const bg = t.bag as Record<string, unknown>;
        const out: Record<string, unknown> = {};
        for (const k of ['heading', 'emptyTitle', 'orderConfirmedTitle']) {
          const val = cleanString(bg[k], 80);
          if (val !== null) out[k] = val;
        }
        if (typeof bg.freeShippingThreshold === 'number' && Number.isFinite(bg.freeShippingThreshold)) {
          out.freeShippingThreshold = Math.max(0, Math.min(10000, Math.round(bg.freeShippingThreshold)));
        }
        if (typeof bg.standardShippingFee === 'number' && Number.isFinite(bg.standardShippingFee)) {
          out.standardShippingFee = Math.max(0, Math.min(500, Math.round(bg.standardShippingFee)));
        }
        if (Object.keys(out).length > 0) cleanText.bag = out;
      }

      if (t.footer && typeof t.footer === 'object') {
        const ft = t.footer as Record<string, unknown>;
        const out: Record<string, string> = {};
        for (const k of ['shopWomenLabel', 'shopMenLabel']) {
          const val = cleanString(ft[k], 48);
          if (val !== null) out[k] = val;
        }
        if (Object.keys(out).length > 0) cleanText.footer = out;
      }

      if (Object.keys(cleanText).length > 0) {
        cleanCfg.text = cleanText;
      }
    }

    result.config = cleanCfg;
  }

  if (Array.isArray(body.products)) {
    const cleanProducts: Record<string, unknown>[] = [];
    for (const item of body.products.slice(0, 150)) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const p = item as Record<string, unknown>;
      const id = cleanString(p.id, 64);
      const title = cleanString(p.title, 120);
      const department = p.department === 'Women' ? 'Women' : 'Men';
      const category = ['Jackets', 'Shirts', 'Pants', 'Boots'].includes(String(p.category))
        ? String(p.category)
        : 'Jackets';
      const price =
        typeof p.price === 'number' && Number.isFinite(p.price)
          ? Math.max(1, Math.min(50000, Math.round(p.price)))
          : 190;
      const primaryViewRaw =
        p.primaryView && typeof p.primaryView === 'object'
          ? (p.primaryView as Record<string, unknown>)
          : {};
      const hoverViewRaw =
        p.hoverView && typeof p.hoverView === 'object'
          ? (p.hoverView as Record<string, unknown>)
          : {};
      const primarySrc = isSafeMediaUrl(primaryViewRaw.src) ? primaryViewRaw.src.trim() : '';
      const hoverSrc = isSafeMediaUrl(hoverViewRaw.src)
        ? hoverViewRaw.src.trim()
        : primarySrc;

      if (!id || !title || !primarySrc) continue;

      const variantsRaw = Array.isArray(p.colorVariants) ? p.colorVariants.slice(0, 6) : [];
      const cleanVariants = variantsRaw
        .map((v) => {
          if (!v || typeof v !== 'object') return null;
          const vr = v as Record<string, unknown>;
          const name = cleanString(vr.name, 40) || 'Classic';
          const hex = isHexColor(vr.hex) ? (vr.hex as string).trim() : '#6F4E37';
          const src = isSafeMediaUrl(vr.src) ? (vr.src as string).trim() : primarySrc;
          const hSrc = isSafeMediaUrl(vr.hoverSrc) ? (vr.hoverSrc as string).trim() : undefined;
          const filter = cleanString(vr.filter, 120) || '';
          return { name, hex, src, ...(hSrc ? { hoverSrc: hSrc } : {}), filter };
        })
        .filter((v): v is NonNullable<typeof v> => v !== null);

      const safeSizes = Array.isArray(p.sizes)
        ? p.sizes
            .slice(0, 12)
            .map((s) => cleanString(s, 16))
            .filter((s): s is string => Boolean(s))
        : ['S', 'M', 'L', 'XL'];

      const firstColorHex = cleanVariants[0]?.hex || (isHexColor(p.colorHex) ? String(p.colorHex) : '#6F4E37');
      const firstColorName =
        cleanVariants[0]?.name || cleanString(p.colorName, 40) || 'Espresso Brown';

      cleanProducts.push({
        id,
        title,
        department,
        category,
        price,
        colorName: firstColorName,
        colorHex: firstColorHex,
        colorOptions:
          cleanVariants.length > 0
            ? cleanVariants.map((v) => v.hex)
            : [firstColorHex],
        colorVariants:
          cleanVariants.length > 0
            ? cleanVariants
            : [{ name: firstColorName, hex: firstColorHex, src: primarySrc, filter: '' }],
        material: cleanString(p.material, 160) || 'Fine Atelier Fabric',
        fitNotes: cleanString(p.fitNotes, 160) || 'Tailored true-to-size fit.',
        careInstructions: cleanString(p.careInstructions, 160) || 'Dry clean recommended.',
        description: cleanString(p.description, 400) || title,
        sizes: safeSizes.length > 0 ? safeSizes : ['S', 'M', 'L', 'XL'],
        isBestSeller: Boolean(p.isBestSeller),
        primaryView: {
          src: primarySrc,
          mode: primaryViewRaw.mode === 'cover' ? 'cover' : 'contain',
          ...(typeof primaryViewRaw.scale === 'number' ? { scale: primaryViewRaw.scale } : {}),
          ...(cleanString(primaryViewRaw.origin, 32)
            ? { origin: cleanString(primaryViewRaw.origin, 32) }
            : {}),
        },
        hoverView: {
          src: hoverSrc,
          mode: hoverViewRaw.mode === 'cover' ? 'cover' : hoverViewRaw.mode === 'contain' ? 'contain' : 'zoom',
          ...(typeof hoverViewRaw.scale === 'number' ? { scale: hoverViewRaw.scale } : { scale: 1.35 }),
          ...(cleanString(hoverViewRaw.origin, 32)
            ? { origin: cleanString(hoverViewRaw.origin, 32) }
            : { origin: '50% 35%' }),
        },
      });
    }
    result.products = cleanProducts;
  }

  return result;
}

function readSiteOverrides(): StoreOverridesPayload {
  if (!fs.existsSync(SITE_OVERRIDES_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(SITE_OVERRIDES_FILE, 'utf8')) as StoreOverridesPayload;
  } catch {
    return {};
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Check Admin configuration status (never leaks credentials)
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      res.json({ configured: true, mode: 'env' });
      return;
    }
    const stored = readStoredAdminAuth();
    if (stored) {
      res.json({ configured: true, mode: 'claimed' });
      return;
    }
    res.json({ configured: false, mode: 'setup_required' });
  });

  // One-time first-run admin setup (locked permanently once claimed or env secrets set)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (getEnvAdminCredentials() || readStoredAdminAuth()) {
      res.status(409).json({
        error: 'Admin credentials are already configured. Please sign in instead.',
      });
      return;
    }

    const username = cleanString(req.body?.username, 64);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || username.length < 2) {
      res.status(400).json({ error: 'Username must be at least 2 characters.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const record: StoredAdminAuth = {
      username,
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };

    ensureDataDir();
    fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), { mode: 0o600 });

    const session = signAdminToken(username);
    res.status(201).json({
      token: session.token,
      username,
      expiresAt: session.expiresAt,
      mode: 'claimed',
    });
  });

  // Admin Sign In (strict server-side verification)
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = req.ip || 'local';
    const now = Date.now();
    const attempt = loginAttempts.get(ip);
    if (attempt && attempt.resetAt > now && attempt.count >= 15) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes.' });
      return;
    }

    const username = cleanString(req.body?.username, 64) || '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    let authenticated = false;
    const envCreds = getEnvAdminCredentials();

    if (envCreds) {
      const userMatch = sha256TimingEqual(username, envCreds.username);
      const passMatch = sha256TimingEqual(password, envCreds.password);
      authenticated = userMatch && passMatch;
    } else {
      const stored = readStoredAdminAuth();
      if (!stored) {
        res.status(409).json({
          error: 'Admin setup has not been completed yet.',
          mode: 'setup_required',
        });
        return;
      }
      const userMatch = sha256TimingEqual(username, stored.username);
      const passMatch = verifyScryptPassword(password, stored);
      authenticated = userMatch && passMatch;
    }

    if (!authenticated) {
      const prevCount = attempt && attempt.resetAt > now ? attempt.count : 0;
      loginAttempts.set(ip, { count: prevCount + 1, resetAt: now + 10 * 60 * 1000 });
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }

    loginAttempts.delete(ip);
    const session = signAdminToken(username);
    res.json({
      token: session.token,
      username,
      expiresAt: session.expiresAt,
    });
  });

  // Verify existing in-memory Bearer token
  app.get('/api/admin/verify', requireAdmin, (_req: Request, res: Response) => {
    res.json({ valid: true });
  });

  // Public read of storefront config overrides
  app.get('/api/site-config', (_req: Request, res: Response) => {
    res.json(readSiteOverrides());
  });

  // Admin write of storefront config & catalog overrides
  app.put('/api/admin/site-config', requireAdmin, (req: Request, res: Response) => {
    try {
      const sanitized = sanitizeOverrides(req.body);
      ensureDataDir();
      fs.writeFileSync(SITE_OVERRIDES_FILE, JSON.stringify(sanitized, null, 2), 'utf8');
      res.json(sanitized);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to save storefront configuration.',
      });
    }
  });

  // Admin reset storefront overrides back to default src/siteConfig.ts
  app.delete('/api/admin/site-config', requireAdmin, (_req: Request, res: Response) => {
    if (fs.existsSync(SITE_OVERRIDES_FILE)) {
      fs.unlinkSync(SITE_OVERRIDES_FILE);
    }
    res.json({ reset: true });
  });

  // Vite dev middleware vs static production bundle
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Har storefront server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
