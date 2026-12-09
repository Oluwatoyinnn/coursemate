import React from 'react';

interface FunaabMarkProps {
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

/**
 * Small block-letter FUNAAB tag. Text only: it never replaces the Course Mate brand.
 * Day mode uses emerald-700 (readable at small sizes); dark mode uses emerald-400.
 */
export const FunaabMark: React.FC<FunaabMarkProps> = ({ size = 'xs', className = '' }) => {
  const sizing =
    size === 'md'
      ? 'text-[12px] tracking-[0.32em]'
      : size === 'sm'
      ? 'text-[10.5px] tracking-[0.3em]'
      : 'text-[9px] tracking-[0.3em]';
  return (
    <span
      className={`inline-block font-black uppercase leading-none text-emerald-700 dark:text-emerald-400 ${sizing} ${className}`}
      aria-label="FUNAAB"
    >
      FUNAAB
    </span>
  );
};
