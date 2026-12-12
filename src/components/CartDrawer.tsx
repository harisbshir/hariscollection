import React, { useState } from 'react';
import { Check, Minus, Plus, Trash2, Truck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { GarmentView } from './GarmentView';
import { HarBagIcon } from './HarBagIcon';
import { useSiteConfig } from '../context/SiteConfigContext';
import { CartItem, PageRoute, UserProfile } from '../types/store';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, size: string, delta: number, color?: string) => void;
  onRemoveItem: (productId: string, size: string, color?: string) => void;
  onPlaceOrder: (shippingAddress: string) => Promise<string | null>;
  userProfile: UserProfile | null;
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  onNavigate: (page: PageRoute) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  userProfile,
  isAuthenticated,
  isEmailVerified,
  onNavigate,
}) => {
  const { siteConfig } = useSiteConfig();
  const [address, setAddress] = useState(userProfile?.shippingAddress || '');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const freeShippingThreshold = siteConfig.text.bag.freeShippingThreshold;
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const shippingFee =
    subtotal >= freeShippingThreshold || subtotal === 0
      ? 0
      : siteConfig.text.bag.standardShippingFee;
  const total = subtotal + shippingFee;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const progressPct =
    freeShippingThreshold > 0
      ? Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100))
      : 100;

  const effectiveAddress = address || userProfile?.shippingAddress || '';

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    if (!isAuthenticated) {
      onClose();
      onNavigate('profile');
      return;
    }

    if (!isEmailVerified) {
      setCheckoutError('Please verify your email in Profile before placing an order.');
      return;
    }

    if (effectiveAddress.trim().length < 5) {
      setCheckoutError('Please enter a valid shipping address (minimum 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const orderId = await onPlaceOrder(effectiveAddress.trim());
      if (orderId) {
        setConfirmedOrderId(orderId);
      }
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#23170F]/50 backdrop-blur-sm flex justify-end"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--har-card)] h-full border-l border-[var(--har-border)] flex flex-col justify-between shadow-2xl"
            aria-label="Shopping Bag"
          >
            {/* Header & Free Shipping Progress */}
            <div className="bg-[var(--har-surface)] border-b border-[var(--har-border)]">
              <div className="px-6 py-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-[var(--har-card)] border border-[var(--har-border)] flex items-center justify-center">
                    <HarBagIcon tone="dark" className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[var(--har-ink)] tracking-tight">
                    {siteConfig.text.bag.heading}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrderId(null);
                    onClose();
                  }}
                  aria-label="Close shopping bag"
                  className="p-2 text-[var(--har-muted)] hover:text-[var(--har-ink)] transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {items.length > 0 && !confirmedOrderId && (
                <div className="px-6 pb-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[var(--har-accent-dark)]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Truck size={13} className="text-[var(--har-accent)]" />
                      {remainingForFreeShipping === 0
                        ? 'Complimentary shipping unlocked'
                        : `Add $${remainingForFreeShipping} more for complimentary shipping`}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--har-accent)] tabular-nums">
                      {progressPct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[var(--har-border)] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPct}%` }}
                      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full bg-[var(--har-accent)]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Bag Items Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6 bg-white">
              {confirmedOrderId ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="py-12 text-center"
                >
                  <div className="w-14 h-14 mx-auto mb-4 bg-[#6F4E37] text-white flex items-center justify-center">
                    <Check size={24} />
                  </div>
                  <h3 className="font-display text-3xl font-bold text-[var(--har-ink)] mb-2">
                    {siteConfig.text.bag.orderConfirmedTitle}
                  </h3>
                  <p className="font-mono text-xs text-[var(--har-muted)] mb-7">{confirmedOrderId}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedOrderId(null);
                      onClose();
                      onNavigate('profile');
                    }}
                    className="px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] transition-colors cursor-pointer"
                  >
                    View Order in Profile
                  </button>
                </motion.div>
              ) : items.length === 0 ? (
                <div className="py-16 text-center space-y-6">
                  <div className="w-16 h-16 mx-auto bg-[var(--har-surface)] border border-[var(--har-border)] flex items-center justify-center">
                    <HarBagIcon tone="dark" className="w-7 h-7" />
                  </div>
                  <p className="font-display text-2xl font-medium text-[var(--har-accent-dark)]">
                    {siteConfig.text.bag.emptyTitle}
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigate('women');
                      }}
                      className="px-5 py-2.5 text-xs font-semibold bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] transition-colors cursor-pointer"
                    >
                      {siteConfig.text.hero.shopWomenButton}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigate('men');
                      }}
                      className="px-5 py-2.5 text-xs font-semibold border border-[var(--har-accent)] text-[var(--har-accent)] hover:bg-[var(--har-accent)] hover:text-[var(--har-button-text)] transition-colors cursor-pointer"
                    >
                      {siteConfig.text.hero.shopMenButton}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => {
                    const itemColor = item.selectedColor || item.product.colorName;
                    const variantMatch = item.product.colorVariants.find(
                      (v) => v.name === itemColor
                    );
                    return (
                      <div
                        key={`${item.product.id}-${item.size}-${itemColor}`}
                        className="flex gap-4 p-3 bg-[#FCF9F5] border border-[#E6DACD]"
                      >
                        <div className="w-20 h-24 bg-white border border-[#E6DACD] shrink-0 overflow-hidden">
                          <GarmentView
                            config={item.product.primaryView}
                            overrideSrc={variantMatch?.src}
                            overrideFilter={variantMatch?.filter}
                            alt={item.product.title}
                          />
                        </div>

                        <div className="flex-1 flex flex-col justify-between min-w-0">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-semibold text-[#23170F] leading-snug truncate">
                                {item.product.title}
                              </h3>
                              <button
                                type="button"
                                onClick={() =>
                                  onRemoveItem(item.product.id, item.size, itemColor)
                                }
                                aria-label="Remove item"
                                className="text-[#6B4F3B] hover:text-[#23170F] cursor-pointer shrink-0"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-[#6B4F3B] mt-1">
                              {variantMatch && (
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-[#E6DACD] shrink-0"
                                  style={{ backgroundColor: variantMatch.hex }}
                                />
                              )}
                              <span>
                                Size {item.size} · {itemColor}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between mt-3">
                            <div className="inline-flex items-center bg-white border border-[#E6DACD]">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQty(item.product.id, item.size, -1, itemColor)
                                }
                                aria-label="Decrease quantity"
                                className="p-1.5 text-[#4A3222] hover:bg-[#FCF9F5] cursor-pointer"
                              >
                                <Minus size={12} />
                              </button>
                              <span className="px-3 text-xs font-mono font-semibold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQty(item.product.id, item.size, 1, itemColor)
                                }
                                aria-label="Increase quantity"
                                className="p-1.5 text-[#4A3222] hover:bg-[#FCF9F5] cursor-pointer"
                              >
                                <Plus size={12} />
                              </button>
                            </div>

                            <span className="font-mono text-sm font-bold text-[#6F4E37] tabular-nums">
                              ${item.product.price * item.quantity}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Checkout Summary */}
            {items.length > 0 && !confirmedOrderId && (
              <form
                onSubmit={handleCheckout}
                className="px-6 py-5 bg-[var(--har-surface)] border-t border-[var(--har-border)] space-y-4"
              >
                {isAuthenticated && (
                  <div>
                    <label
                      htmlFor="cart-shipping-address"
                      className="block text-xs font-semibold text-[var(--har-accent-dark)] mb-1.5"
                    >
                      Shipping Address
                    </label>
                    <input
                      id="cart-shipping-address"
                      type="text"
                      maxLength={240}
                      value={effectiveAddress}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street, City, Postal Code"
                      className="w-full px-3.5 py-2.5 text-sm bg-[var(--har-card)] border border-[var(--har-border)] focus:border-[var(--har-accent)] focus:outline-none"
                    />
                  </div>
                )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between text-[var(--har-muted)]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">${subtotal}</span>
                  </div>
                  <div className="flex items-center justify-between text-[var(--har-muted)]">
                    <span>Shipping</span>
                    <span className="font-mono tabular-nums">
                      {shippingFee === 0 ? 'Complimentary' : `$${shippingFee}`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 border-t border-[var(--har-border)] font-bold text-[var(--har-ink)] text-base">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">${total}</span>
                  </div>
                </div>

                {checkoutError && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">
                    {checkoutError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-6 text-sm font-semibold bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {!isAuthenticated
                    ? 'Sign In to Checkout'
                    : submitting
                      ? 'Confirming Order...'
                      : `Place Order · $${total}`}
                </button>
              </form>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
