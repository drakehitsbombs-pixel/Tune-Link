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
        
        {/* LINK block - aligned to baseline with deliberate overlap */}
        <span 
          className="font-wordmark bg-[hsl(var(--accent))] text-[hsl(var(--accent-ink))] select-none flex items-center justify-center"
          style={{
            lineHeight: 1,
            letterSpacing: '-0.02em',
            // Proportional overlap: -0.08em scales with font size
            marginLeft: '-0.08em',
            // Padding creates the block effect, proportional to font
            padding: '0.12em 0.1em 0.18em 0.1em',
            // Slight vertical offset to align cap-height visually
            marginTop: '-0.06em',
            marginBottom: '-0.06em',
          }}
        >
          LINK
        </span>
      </div>
    </div>
  );
});
