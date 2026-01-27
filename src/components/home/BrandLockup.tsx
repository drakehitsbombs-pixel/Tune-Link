import { memo } from "react";

export const BrandLockup = memo(function BrandLockup() {
  return (
    <div className="flex flex-col items-center text-center">
      {/* Tagline - centered on same axis as wordmark */}
      <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.25em] text-[hsl(var(--panel-text))]/40 mb-4 sm:mb-5">
        FIND • CURVE • TUNE
      </p>
      
      {/* Wordmark container - uses slight left offset to optically center */}
      <div 
        className="relative flex items-baseline"
        style={{
          fontSize: 'clamp(3.5rem, 12vw, 9rem)',
          // Slight left padding to optically center the combined wordmark
          // since LINK block adds visual weight to the right
          paddingLeft: '0.02em',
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
        
        {/* LINK block - optically balanced */}
        <span 
          className="font-display bg-[hsl(var(--accent))] text-[hsl(var(--accent-ink))] select-none rounded-[3px]"
          style={{
            lineHeight: 0.85,
            letterSpacing: '-0.02em',
            marginLeft: '-0.015em',
            // Slightly tighter padding for optical balance
            padding: '0.02em 0.06em 0.08em 0.04em',
          }}
        >
          LINK
        </span>
      </div>
    </div>
  );
});
