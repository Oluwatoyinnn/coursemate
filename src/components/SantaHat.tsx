import React from 'react';

/** Decorative Christmas-only hat. Visibility is controlled by the active seasonal root class. */
export const SantaHat: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg aria-hidden="true" viewBox="0 0 44 34" className={`santa-hat pointer-events-none absolute z-20 h-5 w-6 sm:h-6 sm:w-7 ${className}`} fill="none">
    <path d="M5 25C8 13 17 4 29 3C28 12 32 19 39 23L5 25Z" fill="#C9253A" stroke="#8F1428" strokeWidth="1.2"/>
    <path d="M4 24C12 21 28 20 40 23L39 29C27 26 13 28 5 30L4 24Z" fill="#FFF8F0" stroke="#E8DCD5" strokeWidth="1"/>
    <circle cx="30" cy="3.5" r="4" fill="#FFF8F0" stroke="#E8DCD5" strokeWidth="1"/>
  </svg>
);
