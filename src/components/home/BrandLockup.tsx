import { memo } from "react";

export const BrandLockup = memo(function BrandLockup() {
  return (
    <div className="absolute bottom-14 sm:bottom-16 left-6 sm:left-8 lg:left-10">
      {/* Wordmark */}
      <h1 
        className="font-wordmark flex items-end"
        style={{
          fontSize: 'clamp(4.5rem, 16vw, 14rem)',
          lineHeight: '0.82',
        }}
      >
        <span className="text-[hsl(var(--panel-text))]">TUNE</span>
        <span 
          className="bg-[hsl(var(--accent))] text-[hsl(var(--accent-ink))]"
          style={{
            padding: '0.06em 0.05em 0.12em 0.05em',
          }}
        >
          LINK
        </span>
      </h1>
      
      {/* Tagline */}
      <p className="mt-3 sm:mt-4 nav-link text-[10px] sm:text-[11px] text-[hsl(var(--panel-text))]/60 tracking-[0.2em]">
        FIND • CURVE • TUNE
      </p>
    </div>
  );
});
