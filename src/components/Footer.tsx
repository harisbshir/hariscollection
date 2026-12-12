import React from 'react';
import { HarLogo } from './HarLogo';
import { useSiteConfig } from '../context/SiteConfigContext';
import { PageRoute } from '../types/store';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { siteConfig } = useSiteConfig();

  const links: { page: PageRoute; label: string }[] = [
    { page: 'home', label: siteConfig.text.nav.home },
    { page: 'jackets', label: siteConfig.text.nav.jackets },
    { page: 'shirts', label: siteConfig.text.nav.shirts },
    { page: 'pants', label: siteConfig.text.nav.pants },
    { page: 'boots', label: siteConfig.text.nav.boots },
    { page: 'women', label: siteConfig.text.footer.shopWomenLabel },
    { page: 'men', label: siteConfig.text.footer.shopMenLabel },
    { page: 'profile', label: siteConfig.text.nav.profile },
  ];

  return (
    <footer className="bg-[var(--har-footer-bg)] text-white border-t border-[var(--har-accent)]">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <HarLogo tone="light" />
          <span className="text-xs text-[var(--har-border)]">
            {siteConfig.brand.collectionSubtitle}
          </span>
        </div>

        <nav className="flex flex-wrap items-center gap-5 text-sm text-[var(--har-soft)]" aria-label="Footer Navigation">
          {links.map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => onNavigate(item.page)}
              className="hover:text-[var(--har-logo-accent)] transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <p className="text-xs text-[var(--har-logo-accent)]">
          © {new Date().getFullYear()} {siteConfig.brand.copyrightText}
        </p>
      </div>
    </footer>
  );
};
