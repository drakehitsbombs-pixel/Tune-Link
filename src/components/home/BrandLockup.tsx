import { memo } from "react";

export const BrandLockup = memo(function BrandLockup() {
  return (
    <div className="flex flex-col items-center text-center">
      {/* Tagline - 8px spacing unit */}
      <p className="nav-link text-[10px] sm:text-[11px] text-[hsl(var(--panel-text))]/60 tracking-[0.2em] mb-4 sm:mb-6">
        FIND • CURVE • TUNE
      </p>
      
      {/* Wordmark - optically centered as single unit */}
      <h1 
        className="font-wordmark flex items-end leading-none"
        style={{
          fontSize: 'clamp(4rem, 14vw, 12rem)',
          lineHeight: '0.85',
        }}
      >
        <span className="text-[hsl(var(--panel-text))]">TUNE</span>
        <span 
          className="bg-[hsl(var(--accent))] text-[hsl(var(--accent-ink))] relative"
          style={{
            padding: '0.08em 0.06em 0.14em 0.06em',
            marginLeft: '-0.02em', // Optical adjustment for tight fit
          }}
        >
          LINK
        </span>
      </h1>
    </div>
  );
});
