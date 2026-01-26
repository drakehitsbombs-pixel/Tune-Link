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
        
        {/* LINK block - tighter padding, less overlap */}
        <span 
          className="font-wordmark bg-[hsl(var(--accent))] text-[hsl(var(--accent-ink))] select-none flex items-center justify-center"
          style={{
            lineHeight: 1,
            letterSpacing: '-0.02em',
            // Reduced overlap
            marginLeft: '-0.03em',
            // Tighter padding around text
            padding: '0.06em 0.05em 0.1em 0.05em',
            // Minimal vertical adjustment
            marginTop: '-0.02em',
            marginBottom: '-0.02em',
          }}
        >
          LINK
        </span>
      </div>
    </div>
  );
});
