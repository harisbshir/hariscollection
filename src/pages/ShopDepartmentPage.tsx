import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ProductCard } from '../components/ProductCard';
import { useSiteConfig } from '../context/SiteConfigContext';
import { CategoryFilter, Department, Product } from '../types/store';

interface ShopDepartmentPageProps {
  department: Department;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product, size: string, quantity?: number, selectedColor?: string) => void;
  onSelectProduct: (product: Product, colorIdx?: number) => void;
}

const CATEGORIES: CategoryFilter[] = ['All', 'Jackets', 'Shirts', 'Pants', 'Boots'];

export const ShopDepartmentPage: React.FC<ShopDepartmentPageProps> = ({
  department,
  wishlistIds,
  onToggleWishlist,
  onQuickAdd,
  onSelectProduct,
}) => {
  const { siteConfig, products } = useSiteConfig();
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const filteredProducts = useMemo(() => {
    const base = products.filter(
      (p) =>
        p.department === department &&
        (selectedCategory === 'All' || p.category === selectedCategory)
    );

    if (sortBy === 'price-asc') {
      return [...base].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...base].sort((a, b) => b.price - a.price);
    }
    return base;
  }, [products, department, selectedCategory, sortBy]);

  const headerImage = siteConfig.media.departmentBanners[department];

  return (
    <div className="min-h-[80vh] bg-[var(--har-surface)]">
      <section className="bg-[var(--har-bg)] border-b border-[var(--har-border)] overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-10 py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <motion.div
            key={`${department}-title`}
            initial={{ opacity: 0, x: -52 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-2"
          >
            <span className="text-xs font-semibold tracking-[0.2em] uppercase text-[var(--har-accent)] block">
              {siteConfig.brand.collectionSubtitle}
            </span>
            <h1 className="font-display text-4xl lg:text-5xl font-semibold text-[var(--har-ink)]">
              {department === 'Men'
                ? siteConfig.text.hero.shopMenButton
                : siteConfig.text.hero.shopWomenButton}
            </h1>
            <p className="text-xs font-mono text-[#6B4F3B] tabular-nums">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'Piece' : 'Pieces'}
            </p>
          </motion.div>

          <motion.div
            key={`${department}-img`}
            initial={{ opacity: 0, x: 52 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 aspect-[16/7] bg-white border border-[#E6DACD] overflow-hidden"
          >
            <img
              src={headerImage}
              alt={`Har ${department} Collection`}
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
          </motion.div>
        </div>

        {/* Category Filter & Sort Bar */}
        <div className="border-t border-[#E6DACD] bg-[#FCF9F5]">
          <div className="max-w-[1440px] mx-auto px-5 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div
              className="flex items-center gap-1.5 overflow-x-auto max-w-full"
              role="tablist"
              aria-label={`${department} Categories`}
            >
              {CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-4 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[var(--har-accent)] text-[var(--har-button-text)] border-[var(--har-accent)]'
                        : 'bg-[var(--har-card)] text-[var(--har-accent-dark)] border-[var(--har-border)] hover:border-[var(--har-accent)]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor={`sort-${department}`} className="text-xs font-semibold text-[#4A3222]">
                Sort
              </label>
              <select
                id={`sort-${department}`}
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
