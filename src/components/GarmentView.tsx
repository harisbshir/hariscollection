import React, { useState } from 'react';
import { GarmentImageConfig } from '../types/store';

interface GarmentViewProps {
  config: GarmentImageConfig;
  alt: string;
  className?: string;
  overrideSrc?: string;
  overrideFilter?: string;
  loading?: 'lazy' | 'eager';
}

export const GarmentView: React.FC<GarmentViewProps> = ({
  config,
  alt,
  className = '',
  overrideSrc,
  overrideFilter,
  loading = 'lazy',
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`w-full h-full bg-[#FCF9F5] flex items-center justify-center p-3 text-center ${className}`}
      >
        <span className="font-display text-sm text-[#4A3222]">{alt}</span>
      </div>
    );
  }

  const resolvedSrc = overrideSrc || config.src;
  const resolvedFilter = overrideFilter !== undefined ? overrideFilter : config.filter;

  return (
    <div className={`relative w-full h-full overflow-hidden bg-white ${className}`}>
      <img
        src={resolvedSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={`w-full h-full mix-blend-multiply transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          config.mode === 'contain' ? 'object-contain p-2.5' : 'object-cover'
        }`}
        style={{
          transform: config.scale ? `scale(${config.scale})` : undefined,
          transformOrigin: config.origin || '50% 45%',
          filter: resolvedFilter || undefined,
        }}
      />
    </div>
  );
};
