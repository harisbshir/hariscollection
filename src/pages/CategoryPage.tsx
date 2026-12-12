import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ProductCard } from '../components/ProductCard';
import { useSiteConfig } from '../context/SiteConfigContext';
import { Category, Department, Product } from '../types/store';

interface CategoryPageProps {
  category: Category;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product, size: string, quantity?: number, selectedColor?: string) => void;
  onSelectProduct: (product: Product, colorIdx?: number) => void;
}

export const CategoryPage: React.FC<CategoryPageProps> = ({
  category,
  wishlistIds,
  onToggleWishlist,
  onQuickAdd,
  onSelectProduct,
}) => {
  const { siteConfig, products } = useSiteConfig();
  const [selectedDept, setSelectedDept] = useState<'All' | Department>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const bannerSrc = siteConfig.media.categoryBanners[category];

  const filteredProducts = useMemo(() => {
    const base = products.filter(
      (p) =>
        p.category === category &&
        (selectedDept === 'All' || p.department === selectedDept)
    );

    if (sortBy === 'price-asc') {
      return [...base].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...base].sort((a, b) => b.price - a.price);
    }
    return base;
  }, [products, category, selectedDept, sortBy]);

  return (
    <div className="min-h-[82vh] bg-[#FCF9F5]">
      {/* Editorial Category Banner */}
      <section className="bg-white border-b border-[#E6DACD] overflow-hidden">
        <div className="relative w-full aspect-[16/6] min-h-[240px] sm:min-h-[320px] overflow-hidden bg-white">
          <motion.img
            key={category}
            initial={{ scale: 1.09, opacity: 0.85 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            src={bannerSrc}
            alt={`${category} — Har Collection`}
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-[#23170F]/82 via-[#23170F]/25 to-transparent pointer-events-none" />

          <div className="absolute inset-0 max-w-[1440px] mx-auto px-5 lg:px-10 pb-8 sm:pb-11 flex flex-col justify-end">
            <motion.span
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="text-xs font-semibold tracking-[0.24em] uppercase text-[#E6DACD] mb-2"
            >
              {siteConfig.brand.collectionSubtitle}
            </motion.span>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <motion.h1
                initial={{ opacity: 0, x: -48 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-none"
              >
                {category}
              </motion.h1>
              <motion.span
                initial={{ opacity: 0, x: 36 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
                className="font-mono text-xs text-[#F6EFE8] tabular-nums"
              >
                {filteredProducts.length} {filteredProducts.length === 1 ? 'Piece' : 'Pieces'}
              </motion.span>
            </div>
          </div>
        </div>

        {/* Department Filter & Sort Bar */}
        <div className="border-t border-[#E6DACD] bg-[#FCF9F5]">
          <div className="max-w-[1440px] mx-auto px-5 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div
              className="flex items-center gap-1.5"
              role="tablist"
              aria-label={`${category} Department Filter`}
            >
              {(
                [
                  { id: 'All', label: siteConfig.text.home.filterAll },
                  { id: 'Women', label: siteConfig.text.home.filterWomen },
                  { id: 'Men', label: siteConfig.text.home.filterMen },
                ] as const
              ).map((tab) => {
                const active = selectedDept === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedDept(tab.id)}
                    className={`px-4 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[var(--har-accent)] text-[var(--har-button-text)] border-[var(--har-accent)]'
                        : 'bg-[var(--har-card)] text-[var(--har-accent-dark)] border-[var(--har-border)] hover:border-[var(--har-accent)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor={`sort-${category}`} className="text-xs font-semibold text-[#4A3222]">
                Sort
              </label>
              <select
                id={`sort-${category}`}
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')
                }
                className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#E6DACD] text-[#23170F] focus:border-[#6F4E37] focus:outline-none cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Responsive Product Grid: 2 Mobile, 3 Tablet, 4 Desktop */}
      <section className="max-w-[1440px] mx-auto px-5 lg:px-10 py-10 lg:py-12">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
          {filteredProducts.map((product, index) => (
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
      </section>
    </div>
  );
};
