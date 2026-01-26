import { memo } from "react";

export const BrandLockup = memo(function BrandLockup() {
  return (
    <div 
      className="absolute"
      style={{
        left: 'clamp(24px, 4vw, 64px)',
        bottom: 'clamp(88px, 10vh, 136px)', /* 72px mobile + 16px tagline offset, 92px desktop + 44px strip */
      }}
    >
      {/* Tagline - positioned above the wordmark area, 24px above strip on desktop, 16px on mobile */}
      <p 
        className="nav-link text-[10px] sm:text-[11px] text-[hsl(var(--panel-text))]/60 tracking-[0.2em] mb-3 sm:mb-4"
      >
        FIND • CURVE • TUNE
      </p>
      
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
    </div>
  );
});
