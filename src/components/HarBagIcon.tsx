import React from 'react';
import { SITE_CONFIG } from '../siteConfig';

interface HarBagIconProps {
  className?: string;
  tone?: 'dark' | 'light';
}

export const HarBagIcon: React.FC<HarBagIconProps> = ({
  className = 'w-5 h-5',
  tone = 'dark',
}) => {
  const strokeInk = tone === 'dark' ? SITE_CONFIG.colors.inkPrimary : SITE_CONFIG.colors.buttonText;
  const woodAccent = tone === 'dark' ? SITE_CONFIG.colors.primaryAccent : SITE_CONFIG.colors.logoAccent;

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Structured Architectural Tote Body */}
      <path
        d="M4.5 8.5H19.5L20.5 20.5H3.5L4.5 8.5Z"
        stroke={strokeInk}
        strokeWidth="1.75"
        strokeLinejoin="miter"
      />
      {/* Sculpted Bag Handle */}
      <path
        d="M8.5 8.5V6.2C8.5 4.267 10.067 2.7 12 2.7C13.933 2.7 15.5 4.267 15.5 6.2V8.5"
        stroke={strokeInk}
        strokeWidth="1.75"
        strokeLinecap="square"
      />
      {/* Signature Har Architectural H-Clasp Detail */}
      <path
        d="M9.5 12V16.5M14.5 12V16.5M9.5 14.25H14.5"
        stroke={woodAccent}
        strokeWidth="1.5"
        strokeLinecap="square"
      />
      <path
        d="M12 11.4V13"
        stroke={strokeInk}
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    </svg>
  );
};
