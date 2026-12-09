import React from 'react';

type SeasonalMode = 'christmas' | 'newyear';
const stars = Array.from({ length: 42 }, (_, index) => ({
  left: `${(index * 47 + 13) % 100}%`,
  top: `${(index * 31 + 7) % 100}%`,
  size: `${index % 9 === 0 ? 3 : index % 4 === 0 ? 2 : 1}px`,
  delay: `${(index * 0.41) % 7}s`,
  duration: `${3.8 + (index % 6) * 0.8}s`,
  opacity: 0.24 + (index % 5) * 0.1,
}));

const snow = Array.from({ length: 18 }, (_, index) => ({ left: `${(index * 59 + 7) % 100}%`, delay: `${(index * 0.83) % 14}s`, duration: `${12 + (index % 7) * 2}s`, size: `${2 + (index % 3)}px`, drift: `${(index % 2 ? 1 : -1) * (12 + index % 18)}px` }));

export const Starfield: React.FC<{ season: SeasonalMode }> = ({ season }) => (
  <div className={`cosmic-starfield seasonal-stars-${season}`} aria-hidden="true">
    {stars.map((star, index) => <i key={`star-${index}`} style={{ left: star.left, top: star.top, width: star.size, height: star.size, animationDelay: star.delay, animationDuration: star.duration, opacity: star.opacity }} />)}
    {season === 'christmas' && snow.map((flake, index) => <b key={`snow-${index}`} className="seasonal-snowflake" style={{ left: flake.left, animationDelay: flake.delay, animationDuration: flake.duration, width: flake.size, height: flake.size, ['--snow-drift' as string]: flake.drift } as React.CSSProperties} />)}
  </div>
);
