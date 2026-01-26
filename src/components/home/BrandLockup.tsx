import { memo } from "react";

export const BrandLockup = memo(function BrandLockup() {
  return (
    <div className="flex flex-col items-center text-center px-6 sm:px-12 md:px-16">
      {/* Tagline */}
      <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.2em] text-[hsl(var(--panel-text))]/40 mb-3 sm:mb-4">
        FIND • CURVE • TUNE
      </p>
      
      {/* Unified lockup container */}
      <div 
        className="relative flex items-baseline"
        style={{
          fontSize: 'clamp(3.5rem, 12vw, 10rem)',
        }}
      >
        {/* TUNE text */}
        <span 
          className="font-display text-[hsl(var(--panel-text))] select-none"
          style={{
            lineHeight: 0.85,
            letterSpacing: '-0.02em',
          }}
        >
          TUNE
        </span>
        
        {/* LINK block - tight, balanced */}
        <span 
          className="font-display bg-[hsl(var(--accent))] text-[hsl(var(--accent-ink))] select-none rounded-sm"
          style={{
            lineHeight: 0.85,
            letterSpacing: '-0.02em',
            marginLeft: '-0.01em',
            padding: '0.01em 0.03em 0.04em 0.03em',
          }}
        >
          LINK
        </span>
      </div>
    </div>
  );
});
