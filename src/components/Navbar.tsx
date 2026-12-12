import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { HarBagIcon } from './HarBagIcon';
import { HarLogo } from './HarLogo';
import { useSiteConfig } from '../context/SiteConfigContext';
import { Category, PageRoute } from '../types/store';

interface NavbarProps {
  currentPage: PageRoute;
  activeNavSection: 'home' | Category | 'profile';
  onSelectHome: () => void;
  onSelectCategorySection: (category: Category) => void;
  onSelectProfile: () => void;
  cartCount: number;
  onOpenCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  activeNavSection,
  onSelectHome,
  onSelectCategorySection,
  onSelectProfile,
  cartCount,
  onOpenCart,
}) => {
  const { siteConfig } = useSiteConfig();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks: { id: 'home' | Category | 'profile'; label: string; action: () => void }[] = [
    {
      id: 'home',
      label: siteConfig.text.nav.home,
      action: () => {
        setMobileMenuOpen(false);
        onSelectHome();
      },
    },
    {
      id: 'Jackets',
      label: siteConfig.text.nav.jackets,
      action: () => {
        setMobileMenuOpen(false);
        onSelectCategorySection('Jackets');
      },
    },
    {
      id: 'Shirts',
      label: siteConfig.text.nav.shirts,
      action: () => {
        setMobileMenuOpen(false);
        onSelectCategorySection('Shirts');
      },
    },
    {
      id: 'Pants',
      label: siteConfig.text.nav.pants,
      action: () => {
        setMobileMenuOpen(false);
        onSelectCategorySection('Pants');
      },
    },
    {
      id: 'Boots',
      label: siteConfig.text.nav.boots,
      action: () => {
        setMobileMenuOpen(false);
        onSelectCategorySection('Boots');
      },
    },
    {
      id: 'profile',
      label: siteConfig.text.nav.profile,
      action: () => {
        setMobileMenuOpen(false);
        onSelectProfile();
      },
    },
  ];

  const resolvedActive =
    currentPage === 'profile'
      ? 'profile'
      : currentPage === 'jackets'
        ? 'Jackets'
        : currentPage === 'shirts'
          ? 'Shirts'
          : currentPage === 'pants'
            ? 'Pants'
            : currentPage === 'boots'
              ? 'Boots'
              : currentPage === 'home'
                ? activeNavSection
                : '';

  return (
    <header className="sticky top-0 z-40 w-full bg-[var(--har-bg)]/95 backdrop-blur-md border-b border-[var(--har-border)]">
      <div className="max-w-[1440px] mx-auto px-5 lg:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Logo */}
        <button
          type="button"
          onClick={onSelectHome}
          className="cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--har-accent)] focus-visible:outline-offset-4 whitespace-nowrap shrink-0"
          aria-label="Har Home"
        >
          <HarLogo />
        </button>

        {/* Zone 2: Top Categories */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
          {navLinks.map((item) => {
            const isActive = resolvedActive === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className={`relative py-1 text-sm font-semibold transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--har-accent)] ${
                  isActive
                    ? 'text-[var(--har-accent)]'
                    : 'text-[var(--har-ink)] hover:text-[var(--har-accent)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="har-nav-underline"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[var(--har-accent)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (Bag) + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[var(--har-accent)] text-[var(--har-button-text)] hover:bg-[var(--har-accent-dark)] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-[var(--har-accent)] focus-visible:outline-offset-2"
          >
            <HarBagIcon tone="light" className="w-4 h-4" />
            <span>
              {siteConfig.text.nav.bag} ({cartCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#23170F] hover:bg-[#FCF9F5] transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden bg-white border-b border-[#E6DACD] px-6 py-4 flex flex-col gap-1"
            aria-label="Mobile Navigation"
          >
            {navLinks.map((item) => {
              const isActive = resolvedActive === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.action}
                  className={`w-full text-left py-3 px-2 text-sm font-semibold border-b border-[#F6EFE8] last:border-b-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#6F4E37]'
                      : 'text-[#23170F] hover:text-[#6F4E37]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};
