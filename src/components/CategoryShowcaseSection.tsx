import React, { useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ProductCard } from './ProductCard';
import { useSiteConfig } from '../context/SiteConfigContext';
import { Category, Product } from '../types/store';

interface CategoryShowcaseSectionProps {
  id: string;
  category: Category;
  editionLabel: string;
  bannerImage: string;
  slideDirection?: 'left' | 'right';
  products: Product[];
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product, size: string, quantity?: number, selectedColor?: string) => void;
  onSelectProduct: (product: Product, colorIdx?: number) => void;
  onExploreCollection: (category: Category) => void;
}

export const CategoryShowcaseSection: React.FC<CategoryShowcaseSectionProps> = ({
  id,
  category,
  editionLabel,
  bannerImage,
  slideDirection = 'left',
  products,
  wishlistIds,
  onToggleWishlist,
  onQuickAdd,
  onSelectProduct,
  onExploreCollection,
}) => {
  const { siteConfig } = useSiteConfig();
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const bannerScale = useTransform(scrollYProgress, [0, 0.5, 1], [1.07, 1.0, 1.04]);
  const titleX = useTransform(
    scrollYProgress,
    [0.05, 0.45],
    slideDirection === 'left' ? [-44, 0] : [44, 0]
  );

  const slideOffset = slideDirection === 'left' ? -68 : 68;

  return (
    <section
      ref={sectionRef}
      id={id}
      className="border-t border-[var(--har-border)] bg-[var(--har-bg)] py-14 lg:py-20 overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-5 lg:px-10 space-y-9">
        {/* Scroll & Slide Animated Editorial Category Banner */}
        <motion.div
          initial={{ opacity: 0, x: slideOffset }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.18 }}
          transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
          className="group relative w-full aspect-[16/7] min-h-[250px] sm:min-h-[360px] bg-[var(--har-card)] border border-[var(--har-border)] overflow-hidden shadow-[0_14px_40px_rgba(35,23,15,0.06)]"
        >
          <motion.div
            style={{ scale: bannerScale }}
            className="w-full h-full will-change-transform"
          >
            <img
              src={bannerImage}
              alt={`${category} — Har Collection`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
            />
          </motion.div>

          {/* Subtle Architectural Corner Frame + Warm Scrim */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#23170F]/82 via-[#23170F]/22 to-[#23170F]/10 pointer-events-none" />
          <div className="absolute inset-3 sm:inset-5 border border-white/25 pointer-events-none" />

          <motion.span
            initial={{ opacity: 0, y: -16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-6 left-6 sm:top-9 sm:left-9 text-[11px] font-mono tracking-[0.26em] uppercase text-[#F6EFE8] bg-[#23170F]/55 backdrop-blur-xs px-3 py-1.5 border border-white/20"
          >
            {editionLabel}
          </motion.span>

          <div className="absolute inset-x-0 bottom-0 p-7 sm:p-10 lg:p-12 flex flex-col items-center justify-end text-center gap-3.5">
            <motion.h2
              style={{ x: titleX }}
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-none will-change-transform"
            >
              {category}
            </motion.h2>

            <motion.button
              type="button"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.9, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => onExploreCollection(category)}
              className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold tracking-[0.24em] uppercase text-white hover:text-[#F6EFE8] transition-all border-b border-white/80 pb-1.5 cursor-pointer group/btn"
            >
              {siteConfig.text.home.categoryCtaLabel}{' '}
              <ArrowRight
                size={15}
                className="transition-transform duration-300 group-hover/btn:translate-x-1.5"
              />
            </motion.button>
          </div>
        </motion.div>

        {/* Responsive Product Grid: 2 Mobile, 3 Tablet, 4 Desktop */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
          {products.map((product, index) => (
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
      </div>
    </section>
  );
};
