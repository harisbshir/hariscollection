import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { motion } from 'motion/react';
import { GarmentView } from './GarmentView';
import { Product } from '../types/store';

interface ProductCardProps {
  product: Product;
  index: number;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product, size: string, quantity?: number, selectedColor?: string) => void;
  onSelectProduct: (product: Product, initialColorIdx?: number) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  index,
  isWishlisted,
  onToggleWishlist,
  onQuickAdd,
  onSelectProduct,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);

  const activeVariant =
    product.colorVariants[selectedColorIdx] || product.colorVariants[0];

  // Extended waterfall cascade across 4-column rows
  const waterfallDelay = Math.min((index % 4) * 0.14 + Math.floor(index / 4) * 0.12, 0.56);

  const resolvedHoverSrc =
    activeVariant?.hoverSrc ||
    (activeVariant?.src && product.hoverView.src === product.primaryView.src
      ? activeVariant.src
      : product.hoverView.src);

  return (
    <motion.article
      initial={{ opacity: 0, y: 46 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.88,
        delay: waterfallDelay,
        ease: [0.16, 1, 0.3, 1],
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group flex flex-col bg-[var(--har-card)] border border-[var(--har-border)] hover:border-[var(--har-accent)] hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(35,23,15,0.08)] transition-all duration-300"
    >
      {/* Pure White Full-Garment Stage with Dual-Image Cursor Swap */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-white border-b border-[#F2EBE3]">
        <button
          type="button"
          onClick={() => onSelectProduct(product, selectedColorIdx)}
          className="block w-full h-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[#6F4E37]"
          aria-label={`View ${product.title}`}
        >
          {/* Image 1: Full isolated garment on pure white */}
          <div
            className={`absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isHovered ? 'opacity-0 scale-[1.03]' : 'opacity-100 scale-100'
            }`}
          >
            <GarmentView
              config={product.primaryView}
              overrideSrc={activeVariant?.src}
              overrideFilter={activeVariant?.filter}
              alt={`${product.title} — ${activeVariant?.name || product.colorName}`}
            />
          </div>

          {/* Image 2: Detail / Secondary view on hover */}
          <div
            className={`absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isHovered ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.98]'
            }`}
          >
            <GarmentView
              config={product.hoverView}
              overrideSrc={resolvedHoverSrc}
              overrideFilter={activeVariant?.filter}
              alt={`${product.title} alternate view`}
            />
          </div>
        </button>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? `Remove ${product.title} from saved` : `Save ${product.title}`}
          className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center bg-white/95 border border-[#E6DACD] text-[#23170F] hover:border-[#6F4E37] transition-colors cursor-pointer"
        >
          <Heart
            size={14}
            className={isWishlisted ? 'fill-[#6F4E37] text-[#6F4E37]' : 'text-[#6B4F3B]'}
          />
        </button>

        {/* Minimal 01 / 02 View Progress Bar */}
        <div className="absolute top-3 left-3 z-10 pointer-events-none flex items-center gap-1 bg-white/95 px-2 py-1 border border-[#F2EBE3]">
          <span
            className={`w-3.5 h-[2px] transition-colors duration-300 ${
              !isHovered ? 'bg-[#6F4E37]' : 'bg-[#E6DACD]'
            }`}
          />
          <span
            className={`w-3.5 h-[2px] transition-colors duration-300 ${
              isHovered ? 'bg-[#6F4E37]' : 'bg-[#E6DACD]'
            }`}
          />
        </div>

        {/* Slide-Up Quick-Add Size Bar on Hover */}
        <div
          className={`absolute inset-x-0 bottom-0 z-10 bg-white/95 backdrop-blur-xs border-t border-[#E6DACD] px-2.5 py-2 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isHovered ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
          }`}
        >
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            {product.sizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickAdd(product, size, 1, activeVariant?.name || product.colorName);
                }}
                className="min-w-[28px] h-6 px-2 text-[11px] font-semibold text-[#23170F] bg-[#FCF9F5] border border-[#E6DACD] hover:bg-[#6F4E37] hover:text-white hover:border-[#6F4E37] transition-colors cursor-pointer"
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tailored Card Footer with Clear Hierarchy & Interactive Color Swatches */}
      <div className="p-3.5 flex flex-col flex-1 justify-between gap-2.5 bg-[var(--har-card)]">
        <div className="flex items-start justify-between gap-2.5">
          <button
            type="button"
            onClick={() => onSelectProduct(product, selectedColorIdx)}
            className="font-display text-left text-[14px] font-semibold text-[var(--har-ink)] hover:text-[var(--har-accent)] transition-colors line-clamp-1 cursor-pointer leading-snug"
          >
            {product.title}
          </button>
          <span className="font-mono text-[13px] font-medium text-[var(--har-accent)] tabular-nums shrink-0 pt-0.5">
            ${product.price}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--har-soft)]">
          <span className="text-[11px] font-medium text-[var(--har-muted)] truncate">
            {product.category} <span aria-hidden="true">·</span> {activeVariant?.name || product.colorName}
          </span>

          {/* Interactive 3-Color Dots directly switch garment preview on card */}
          <div className="flex items-center gap-1.5 shrink-0">
            {product.colorVariants.map((variant, i) => {
              const active = i === selectedColorIdx;
              return (
                <button
                  key={`${product.id}-c-${variant.name}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedColorIdx(i);
                  }}
                  aria-label={`Preview ${variant.name}`}
                  title={variant.name}
                  className={`w-3.5 h-3.5 rounded-full border transition-transform cursor-pointer ${
                    active
                      ? 'border-white ring-1 ring-[#6F4E37] scale-110'
                      : 'border-[#D5C3B3] hover:scale-110'
                  }`}
                  style={{ backgroundColor: variant.hex }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </motion.article>
  );
};
