import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, Heart, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import { motion } from 'motion/react';
import { GarmentView } from '../components/GarmentView';
import { ProductCard } from '../components/ProductCard';
import { useSiteConfig } from '../context/SiteConfigContext';
import { PageRoute, Product } from '../types/store';

interface ProductPageProps {
  product: Product;
  initialColorIdx?: number;
  wishlistIds: string[];
  onBack: () => void;
  onNavigate: (page: PageRoute) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, size: string, quantity?: number, selectedColor?: string) => void;
  onSelectProduct: (product: Product, colorIdx?: number) => void;
}

export const ProductPage: React.FC<ProductPageProps> = ({
  product,
  initialColorIdx = 0,
  wishlistIds,
  onBack,
  onNavigate,
  onToggleWishlist,
  onAddToCart,
  onSelectProduct,
}) => {
  const { siteConfig, products } = useSiteConfig();
  const [selectedColorIdx, setSelectedColorIdx] = useState(
    initialColorIdx < product.colorVariants.length ? initialColorIdx : 0
  );
  const [selectedSize, setSelectedSize] = useState<string>(product.sizes[0]);
  const [activeLook, setActiveLook] = useState<'primary' | 'hover'>('primary');
  const [quantity, setQuantity] = useState(1);
  const [openSection, setOpenSection] = useState<'craft' | 'fit' | 'shipping'>('craft');
  const [addedFeedback, setAddedFeedback] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const activeVariant =
    product.colorVariants[selectedColorIdx] || product.colorVariants[0];

  const resolvedPrimarySrc = activeVariant?.src || product.primaryView.src;
  const resolvedHoverSrc =
    activeVariant?.hoverSrc ||
    (activeVariant?.src && product.hoverView.src === product.primaryView.src
      ? activeVariant.src
      : product.hoverView.src);

  const activeConfig = activeLook === 'primary' ? product.primaryView : product.hoverView;
  const activeSrc = activeLook === 'primary' ? resolvedPrimarySrc : resolvedHoverSrc;

  const relatedProducts = useMemo(
    () => products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4),
    [products, product.category, product.id]
  );

  const categoryRoute = product.category.toLowerCase() as PageRoute;

  const handleAdd = () => {
    onAddToCart(product, selectedSize, quantity, activeVariant?.name || product.colorName);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="min-h-[85vh] bg-[var(--har-surface)]">
      {/* Breadcrumb Bar */}
      <div className="bg-[var(--har-card)] border-b border-[var(--har-border)]">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[var(--har-muted)]">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--har-ink)] hover:text-[var(--har-accent)] transition-colors cursor-pointer mr-2"
            >
              <ArrowLeft size={14} /> {siteConfig.text.productPage.backButton}
            </button>
            <span className="text-[var(--har-border)]">/</span>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[var(--har-accent)] transition-colors cursor-pointer"
            >
              {siteConfig.text.nav.home}
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => onNavigate(categoryRoute)}
              className="hover:text-[var(--har-accent)] transition-colors cursor-pointer"
            >
              {product.category}
            </button>
            <span>/</span>
            <span className="text-[var(--har-ink)] font-semibold truncate max-w-[200px] sm:max-w-xs">
              {product.title}
            </span>
          </div>

          <span className="text-xs font-mono text-[var(--har-muted)]">
            {product.department === 'Men' ? 'Man' : 'Woman'} Collection
          </span>
        </div>
      </div>

      {/* Main Dedicated Product View */}
      <section className="max-w-[1440px] mx-auto px-5 lg:px-10 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Studio Gallery with Slide-In-Left Animation */}
          <motion.div
            key={`${product.id}-gallery`}
            initial={{ opacity: 0, x: -56 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-4"
          >
            <div className="relative w-full aspect-[4/4.6] bg-white border border-[#E6DACD] overflow-hidden">
              <GarmentView
                config={activeConfig}
                overrideSrc={activeSrc}
                overrideFilter={activeVariant?.filter}
                loading="eager"
                alt={`${product.title} in ${activeVariant?.name || product.colorName}`}
              />

              <div className="absolute top-4 left-4 bg-white/95 border border-[#E6DACD] px-3 py-1.5 text-[11px] font-semibold text-[#4A3222]">
                {activeVariant?.name || product.colorName}
              </div>

              <div className="absolute bottom-4 right-4 bg-white/95 border border-[#E6DACD] px-3 py-1.5 text-[11px] font-mono text-[#6B4F3B]">
                {activeLook === 'primary' ? '01 · Full Studio' : '02 · Detail View'}
              </div>
            </div>

            {/* Interactive View Thumbnails */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveLook('primary')}
                className={`w-20 h-24 bg-white border overflow-hidden transition-all cursor-pointer ${
                  activeLook === 'primary'
                    ? 'border-[#6F4E37] ring-2 ring-[#6F4E37]/25'
                    : 'border-[#E6DACD] hover:border-[#6F4E37]'
                }`}
                aria-label="Studio Front View"
              >
                <GarmentView
                  config={product.primaryView}
                  overrideSrc={resolvedPrimarySrc}
                  overrideFilter={activeVariant?.filter}
                  loading="eager"
                  alt={`${product.title} view 1`}
                />
              </button>

              <button
                type="button"
                onClick={() => setActiveLook('hover')}
                className={`w-20 h-24 bg-white border overflow-hidden transition-all cursor-pointer ${
                  activeLook === 'hover'
                    ? 'border-[#6F4E37] ring-2 ring-[#6F4E37]/25'
                    : 'border-[#E6DACD] hover:border-[#6F4E37]'
                }`}
                aria-label="Detail Zoom View"
              >
                <GarmentView
                  config={product.hoverView}
                  overrideSrc={resolvedHoverSrc}
                  overrideFilter={activeVariant?.filter}
                  loading="eager"
                  alt={`${product.title} view 2`}
                />
              </button>
            </div>
          </motion.div>

          {/* Right Column: Purchase Panel with Slide-In-Right Animation */}
          <motion.div
            key={`${product.id}-info`}
            initial={{ opacity: 0, x: 56 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.95, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 bg-[var(--har-card)] border border-[var(--har-border)] p-6 sm:p-8 space-y-6 lg:sticky lg:top-24"
          >
            <div>
              <span className="text-xs font-semibold tracking-[0.18em] uppercase text-[var(--har-accent)] block mb-2">
                {siteConfig.brand.name} {product.category}
              </span>
              <div className="flex items-start justify-between gap-4">
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--har-ink)] leading-tight">
                  {product.title}
                </h1>
                <span className="font-mono text-2xl font-bold text-[var(--har-accent)] tabular-nums shrink-0 pt-1">
                  ${product.price}
                </span>
              </div>
              <p className="text-sm text-[var(--har-accent-dark)] leading-relaxed mt-4">
                {product.description}
              </p>
            </div>

            {/* Interactive 3-Color Swatches */}
            <div className="pt-5 border-t border-[var(--har-border)]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--har-muted)]">
                  {siteConfig.text.productPage.selectColorLabel}
                </span>
                <span className="text-xs font-semibold text-[var(--har-ink)]">
                  {activeVariant?.name || product.colorName}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {product.colorVariants.map((variant, idx) => {
                  const active = idx === selectedColorIdx;
                  return (
                    <button
                      key={`${product.id}-swatch-${variant.name}`}
                      type="button"
                      onClick={() => setSelectedColorIdx(idx)}
                      className={`inline-flex items-center gap-2 px-3 py-2 border text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#FCF9F5] border-[#6F4E37] text-[#23170F] ring-1 ring-[#6F4E37]'
                          : 'bg-white border-[#E6DACD] text-[#6B4F3B] hover:border-[#6F4E37]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-[#E6DACD] shrink-0"
                        style={{ backgroundColor: variant.hex }}
                      />
                      <span>{variant.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Picker & Quantity */}
            <div className="space-y-4 pt-2">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B4F3B]">
                    Size
                  </span>
                  <span className="text-xs font-semibold text-[#23170F]">{selectedSize}</span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                  {product.sizes.map((size) => {
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`py-2.5 text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--har-accent)] text-[var(--har-button-text)] border-[var(--har-accent)]'
                            : 'bg-[var(--har-surface)] text-[var(--har-ink)] border-[var(--har-border)] hover:border-[var(--har-accent)]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B4F3B]">
                  Quantity
                </span>
                <div className="inline-flex items-center border border-[#E6DACD] bg-[#FCF9F5]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="px-3 py-2 text-[#4A3222] hover:bg-white cursor-pointer"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="px-4 text-xs font-mono font-semibold text-[#23170F] tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    aria-label="Increase quantity"
                    className="px-3 py-2 text-[#4A3222] hover:bg-white cursor-pointer"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            </div>

            {/* Add to Bag & Wishlist */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 py-3.5 px-6 text-sm font-semibold bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] transition-colors flex items-center justify-center gap-2 cursor-pointer tabular-nums"
              >
                {addedFeedback ? (
                  <>
                    <Check size={16} /> {siteConfig.text.productPage.addedFeedback}
                  </>
                ) : (
                  `${siteConfig.text.productPage.addToBagButton} · $${product.price * quantity}`
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={isWishlisted ? 'Remove from saved' : 'Save piece'}
                className="p-3.5 bg-[#FCF9F5] border border-[#E6DACD] hover:border-[#6F4E37] transition-colors cursor-pointer"
              >
                <Heart
                  size={18}
                  className={isWishlisted ? 'fill-[#6F4E37] text-[#6F4E37]' : 'text-[#23170F]'}
                />
              </button>
            </div>

            {/* Trust Strip */}
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-[var(--har-muted)]">
              <div className="flex items-center gap-2 bg-[var(--har-surface)] border border-[var(--har-soft)] px-3 py-2.5">
                <Truck size={15} className="text-[var(--har-accent)] shrink-0" />
                <span>{siteConfig.text.productPage.freeDeliveryText}</span>
              </div>
              <div className="flex items-center gap-2 bg-[var(--har-surface)] border border-[var(--har-soft)] px-3 py-2.5">
                <ShieldCheck size={15} className="text-[var(--har-accent)] shrink-0" />
                <span>{siteConfig.text.productPage.returnsText}</span>
              </div>
            </div>

            {/* Specification Accordion */}
            <div className="border-t border-[var(--har-border)] divide-y divide-[var(--har-border)]">
              <div>
                <button
                  type="button"
                  onClick={() => setOpenSection('craft')}
                  className="w-full py-3 flex items-center justify-between text-xs font-semibold text-[var(--har-ink)] cursor-pointer"
                >
                  <span>{siteConfig.text.productPage.materialHeading}</span>
                  <ChevronDown
                    size={15}
                    className={`text-[var(--har-accent)] transition-transform duration-300 ${
                      openSection === 'craft' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openSection === 'craft' && (
                  <p className="pb-3 text-xs text-[var(--har-accent-dark)] leading-relaxed">
                    {product.material} — {product.description}
                  </p>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setOpenSection('fit')}
                  className="w-full py-3 flex items-center justify-between text-xs font-semibold text-[var(--har-ink)] cursor-pointer"
                >
                  <span>{siteConfig.text.productPage.fitCareHeading}</span>
                  <ChevronDown
                    size={15}
                    className={`text-[var(--har-accent)] transition-transform duration-300 ${
                      openSection === 'fit' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openSection === 'fit' && (
                  <div className="pb-3 space-y-1 text-xs text-[var(--har-accent-dark)]">
                    {product.fitNotes && <p>{product.fitNotes}</p>}
                    {product.careInstructions && <p>{product.careInstructions}</p>}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Related Pieces */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[var(--har-border)] space-y-6">
            <motion.div
              initial={{ opacity: 0, x: -36 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-between"
            >
              <h2 className="font-display text-3xl font-bold text-[var(--har-ink)]">
                {siteConfig.text.productPage.moreInPrefix} {product.category}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate(categoryRoute)}
                className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--har-accent)] border-b border-[var(--har-accent)] pb-0.5 cursor-pointer"
              >
                {siteConfig.text.productPage.viewAllButton}
              </button>
            </motion.div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
              {relatedProducts.map((rel, index) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  index={index}
                  isWishlisted={wishlistIds.includes(rel.id)}
                  onToggleWishlist={onToggleWishlist}
                  onQuickAdd={onAddToCart}
                  onSelectProduct={onSelectProduct}
                />
              ))}
            </div>
          </section>
        )}
      </section>
    </div>
  );
};
