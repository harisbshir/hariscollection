import React from 'react';
import { useSiteConfig } from '../context/SiteConfigContext';

interface HarLogoProps {
  className?: string;
  showWordmark?: boolean;
  tone?: 'dark' | 'light';
}

export const HarLogo: React.FC<HarLogoProps> = ({
  className = '',
  showWordmark = true,
  tone = 'dark',
}) => {
  const { siteConfig } = useSiteConfig();
  const mainInk = tone === 'dark' ? siteConfig.colors.inkPrimary : siteConfig.colors.buttonText;
  const woodAccent = siteConfig.colors.logoAccent;

  return (
    <span className={`inline-flex items-center gap-3 whitespace-nowrap shrink-0 ${className}`}>
      {/* Architectural H Mark matching user logo reference */}
      <svg
        width="26"
        height="24"
        viewBox="0 0 28 26"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Left & Right Vertical Bars + Horizontal Crossbar of H */}
        <path d="M4 3V23" stroke={mainInk} strokeWidth="2.8" strokeLinecap="square" />
        <path d="M24 3V23" stroke={mainInk} strokeWidth="2.8" strokeLinecap="square" />
        <path d="M4 13.5H24" stroke={mainInk} strokeWidth="2.8" strokeLinecap="square" />
        {/* Warm Wooden Brown Vertical Tick inside Top Notch */}
        <path d="M14 3V9.5" stroke={woodAccent} strokeWidth="3.2" strokeLinecap="square" />
      </svg>

      {showWordmark && (
        <span
          className="font-display text-[16px] font-semibold tracking-[0.38em] uppercase leading-none"
          style={{ color: mainInk }}
        >
          {siteConfig.brand.name}
        </span>
      )}
    </span>
  );
};
