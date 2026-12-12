import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CategoryShowcaseSection } from '../components/CategoryShowcaseSection';
import { ProductCard } from '../components/ProductCard';
import { useSiteConfig } from '../context/SiteConfigContext';
import { Category, PageRoute, Product } from '../types/store';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product, size: string, quantity?: number, selectedColor?: string) => void;
  onSelectProduct: (product: Product, colorIdx?: number) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  wishlistIds,
  onToggleWishlist,
  onQuickAdd,
  onSelectProduct,
}) => {
  const { siteConfig, products } = useSiteConfig();
  const [bestDept, setBestDept] = useState<'All' | 'Women' | 'Men'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [showLogoIntro, setShowLogoIntro] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const introTimer = window.setTimeout(() => {
      setShowLogoIntro(false);
    }, 1750);

    const vid = videoRef.current;
    if (vid) {
      vid.muted = true;
      vid.defaultMuted = true;
      vid.setAttribute('playsinline', 'true');
      vid.setAttribute('webkit-playsinline', 'true');
      const playPromise = vid.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Safe fallback if browser holds autoplay until first gesture
        });
      }
    }

    return () => window.clearTimeout(introTimer);
  }, []);

  const ensureVideoPlays = () => {
    const vid = videoRef.current;
    if (vid && vid.paused) {
      vid.muted = true;
      vid.play().catch(() => {});
    }
  };

  const bestProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let pool = products.filter((p) => {
      if (bestDept !== 'All' && p.department !== bestDept) return false;
      if (showSavedOnly && !wishlistIds.includes(p.id)) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q) &&
        !p.colorName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (!q && !showSavedOnly) {
      const bestMatches = pool.filter((p) => p.isBestSeller);
      if (bestMatches.length >= 4) {
        pool = bestMatches;
      } else {
        const rest = pool.filter((p) => !p.isBestSeller);
        pool = [...bestMatches, ...rest];
      }
    }

    return pool.slice(0, 4);
  }, [products, bestDept, searchQuery, showSavedOnly, wishlistIds]);

  const jacketsList = useMemo(
    () => products.filter((p) => p.category === 'Jackets').slice(0, 4),
    [products]
  );
  const shirtsList = useMemo(
    () => products.filter((p) => p.category === 'Shirts').slice(0, 4),
    [products]
  );
  const pantsList = useMemo(
    () => products.filter((p) => p.category === 'Pants').slice(0, 4),
    [products]
  );
  const bootsList = useMemo(
    () => products.filter((p) => p.category === 'Boots').slice(0, 4),
    [products]
  );

  const handleOpenCategoryPage = (category: Category) => {
    onNavigate(category.toLowerCase() as PageRoute);
  };

  return (
    <div className="bg-white overflow-x-clip">
      {/* 1. First-Screen Full-Bleed Background Video with Animated Logo Reveal & Shop Buttons Only */}
      <section className="relative w-full bg-[var(--har-ink)] border-b border-[var(--har-border)] overflow-hidden">
        <div className="relative w-full h-[64svh] sm:h-[72svh] lg:h-[82vh] min-h-[420px] max-h-[820px] overflow-hidden">
          <motion.video
            ref={videoRef}
            initial={{ scale: 1.06 }}
            animate={{ scale: showLogoIntro ? 1.06 : 1 }}
            transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
            src={siteConfig.media.heroVideo}
            poster={siteConfig.media.heroPoster}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            onCanPlay={ensureVideoPlays}
            onLoadedMetadata={ensureVideoPlays}
            aria-label={`${siteConfig.brand.name} collection campaign video`}
            className="w-full h-full object-cover object-center"
          />

          {/* Subtle bottom contrast scrim exclusively for the two shop actions */}
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#23170F]/75 via-[#23170F]/30 to-transparent pointer-events-none" />

          {/* Strictly NO text over the video except Shop Woman & Shop Man buttons */}
          <div className="absolute inset-x-0 bottom-8 sm:bottom-14 z-10 flex items-center justify-center gap-10 sm:gap-20 px-6">
            <motion.button
              type="button"
              initial={{ opacity: 0, x: -40, y: 16 }}
              animate={{
                opacity: showLogoIntro ? 0 : 1,
                x: showLogoIntro ? -40 : 0,
                y: showLogoIntro ? 16 : 0,
              }}
              transition={{ duration: 0.95, delay: showLogoIntro ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => onNavigate('women')}
              className="text-sm sm:text-base font-semibold tracking-[0.26em] uppercase text-white border-b-2 border-white pb-1.5 hover:text-[#F6EFE8] hover:border-[#C8A98E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {siteConfig.text.hero.shopWomenButton}
            </motion.button>
            <motion.button
              type="button"
              initial={{ opacity: 0, x: 40, y: 16 }}
              animate={{
                opacity: showLogoIntro ? 0 : 1,
                x: showLogoIntro ? 40 : 0,
                y: showLogoIntro ? 16 : 0,
              }}
              transition={{ duration: 0.95, delay: showLogoIntro ? 0 : 0.35, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => onNavigate('men')}
              className="text-sm sm:text-base font-semibold tracking-[0.26em] uppercase text-white border-b-2 border-white pb-1.5 hover:text-[#F6EFE8] hover:border-[#C8A98E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {siteConfig.text.hero.shopMenButton}
            </motion.button>
          </div>

          {/* Animated Har Logo Intro Curtain — Draws Logo First, Then Sweeps Up to Reveal Video */}
          <AnimatePresence>
            {showLogoIntro && (
              <motion.div
                initial={{ y: 0, opacity: 1 }}
                exit={{ y: '-100%', opacity: 0.96 }}
                transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 z-20 bg-[var(--har-surface)] flex flex-col items-center justify-center px-6 select-none"
                aria-hidden="true"
              >
                <div className="flex flex-col items-center gap-5">
                  <svg
                    width="64"
                    height="58"
                    viewBox="0 0 28 26"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <motion.path
                      d="M4 3V23"
                      stroke={siteConfig.colors.inkPrimary}
                      strokeWidth="2.4"
                      strokeLinecap="square"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                    />
                    <motion.path
                      d="M24 3V23"
                      stroke={siteConfig.colors.inkPrimary}
                      strokeWidth="2.4"
                      strokeLinecap="square"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.65, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                    />
                    <motion.path
                      d="M4 13.5H24"
                      stroke={siteConfig.colors.inkPrimary}
                      strokeWidth="2.4"
                      strokeLinecap="square"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.55, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    />
                    <motion.path
                      d="M14 3V9.5"
                      stroke={siteConfig.colors.primaryAccent}
                      strokeWidth="2.8"
                      strokeLinecap="square"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.45, delay: 0.48, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </svg>

                  <motion.span
                    initial={{ opacity: 0, letterSpacing: '0.65em', y: 8 }}
                    animate={{ opacity: 1, letterSpacing: '0.45em', y: 0 }}
                    transition={{ duration: 0.75, delay: 0.42, ease: [0.16, 1, 0.3, 1] }}
                    className="font-display text-2xl sm:text-3xl font-bold text-[var(--har-ink)] pl-[0.45em]"
                  >
                    {siteConfig.brand.name}
                  </motion.span>

                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.7, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    className="w-20 h-[1.5px] bg-[var(--har-accent)] origin-center"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* 2. Best Products Section */}
      <section id="section-best-products" className="bg-[var(--har-surface)] py-14 lg:py-20">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <motion.h2
              initial={{ opacity: 0, x: -48 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-3xl lg:text-4xl font-semibold text-[var(--har-ink)]"
            >
              {siteConfig.text.home.bestProductsHeading}
            </motion.h2>

            <motion.div
              initial={{ opacity: 0, x: 48 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center p-1 bg-[var(--har-card)] border border-[var(--har-border)]"
            >
              {(
                [
                  { id: 'All', label: siteConfig.text.home.filterAll },
                  { id: 'Women', label: siteConfig.text.home.filterWomen },
                  { id: 'Men', label: siteConfig.text.home.filterMen },
                ] as const
              ).map((tab) => {
                const active = bestDept === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBestDept(tab.id)}
                    className={`px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[var(--har-accent)] text-[var(--har-button-text)]'
                        : 'text-[var(--har-muted)] hover:text-[var(--har-ink)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.9, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pb-6 border-b border-[var(--har-border)]"
          >
            <div className="relative flex-1">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--har-muted)]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={siteConfig.text.home.searchPlaceholder}
                aria-label="Search products"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[var(--har-card)] border border-[var(--har-border)] text-[var(--har-ink)] placeholder:text-[var(--har-muted)] focus:border-[var(--har-accent)] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowSavedOnly((prev) => !prev)}
              className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                showSavedOnly
                  ? 'bg-[var(--har-accent)] text-[var(--har-button-text)] border-[var(--har-accent)]'
                  : 'bg-[var(--har-card)] text-[var(--har-ink)] border-[var(--har-border)] hover:border-[var(--har-accent)]'
              }`}
            >
              <Bookmark size={14} />
              {siteConfig.text.home.savedButton} ({wishlistIds.length})
            </button>
          </motion.div>

          {bestProducts.length === 0 ? (
            <div className="bg-[var(--har-card)] border border-[var(--har-border)] p-10 text-center">
              <p className="text-sm text-[var(--har-muted)]">
                {siteConfig.text.home.emptySearchMessage}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
              {bestProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  isWishlisted={wishlistIds.includes(product.id)}
                  onToggleWishlist={onToggleWishlist}
                  onQuickAdd={onQuickAdd}
                  onSelectProduct={onSelectProduct}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. Alternating Slide-Left / Slide-Right Category Previews */}
      <CategoryShowcaseSection
        id="section-jackets"
        category="Jackets"
        editionLabel={siteConfig.text.home.categoryEditionLabels.Jackets}
        bannerImage={siteConfig.media.categoryBanners.Jackets}
        slideDirection="left"
        products={jacketsList}
        wishlistIds={wishlistIds}
        onToggleWishlist={onToggleWishlist}
        onQuickAdd={onQuickAdd}
        onSelectProduct={onSelectProduct}
        onExploreCollection={handleOpenCategoryPage}
      />

      <CategoryShowcaseSection
        id="section-shirts"
        category="Shirts"
        editionLabel={siteConfig.text.home.categoryEditionLabels.Shirts}
        bannerImage={siteConfig.media.categoryBanners.Shirts}
        slideDirection="right"
        products={shirtsList}
        wishlistIds={wishlistIds}
        onToggleWishlist={onToggleWishlist}
        onQuickAdd={onQuickAdd}
        onSelectProduct={onSelectProduct}
        onExploreCollection={handleOpenCategoryPage}
      />

      <CategoryShowcaseSection
        id="section-pants"
        category="Pants"
        editionLabel={siteConfig.text.home.categoryEditionLabels.Pants}
        bannerImage={siteConfig.media.categoryBanners.Pants}
        slideDirection="left"
        products={pantsList}
        wishlistIds={wishlistIds}
        onToggleWishlist={onToggleWishlist}
        onQuickAdd={onQuickAdd}
        onSelectProduct={onSelectProduct}
        onExploreCollection={handleOpenCategoryPage}
      />

      <CategoryShowcaseSection
        id="section-boots"
        category="Boots"
        editionLabel={siteConfig.text.home.categoryEditionLabels.Boots}
        bannerImage={siteConfig.media.categoryBanners.Boots}
        slideDirection="right"
        products={bootsList}
        wishlistIds={wishlistIds}
        onToggleWishlist={onToggleWishlist}
        onQuickAdd={onQuickAdd}
        onSelectProduct={onSelectProduct}
        onExploreCollection={handleOpenCategoryPage}
      />
    </div>
  );
};
