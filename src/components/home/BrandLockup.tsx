import { memo } from "react";

export const BrandLockup = memo(function BrandLockup() {
  return (
    <div className="flex flex-col items-center text-center px-6 sm:px-12 md:px-16">
      {/* Tagline - centered above with tight spacing */}
      <p className="nav-link text-[10px] sm:text-[11px] text-[hsl(var(--panel-text))]/50 tracking-[0.2em] mb-3 sm:mb-4">
        FIND • CURVE • TUNE
      </p>
      
      {/* Unified lockup container - single bounding box */}
      <div 
        className="relative flex items-stretch"
        style={{
          // Responsive font size with safe max
          fontSize: 'clamp(3.5rem, 12vw, 10rem)',
        }}
      >
        {/* TUNE text */}
        <span 
          className="font-wordmark text-[hsl(var(--panel-text))] select-none"
          style={{
            lineHeight: 1,
            letterSpacing: '-0.02em',
          }}
        >
          TUNE
        </span>
        
        {/* LINK block - snug padding for balance */}
        <span 
          className="font-wordmark bg-[hsl(var(--accent))] text-[hsl(var(--accent-ink))] select-none"
          style={{
            lineHeight: 1,
            letterSpacing: '-0.02em',
            marginLeft: '-0.02em',
            // Very tight, balanced padding
            padding: '0.02em 0.04em 0.06em 0.04em',
          }}
        >
          LINK
        </span>
      </div>
    </div>
  );
});
