import { memo } from "react";

export const BottomWaveStrip = memo(function BottomWaveStrip() {
  return (
    <div className="flex-shrink-0 w-full h-8 sm:h-10 bg-[hsl(var(--accent))] relative overflow-hidden rounded-b-xl">
      {/* Marquee container */}
      <div className="absolute inset-0 flex items-center">
        <div className="flex animate-marquee whitespace-nowrap">
          {[...Array(20)].map((_, i) => (
            <span 
              key={i} 
              className="mx-6 text-[10px] sm:text-xs font-medium text-[hsl(var(--accent-ink))]/70 tracking-[0.15em] uppercase flex items-center gap-4"
            >
              scroll down
              <span className="text-[hsl(var(--accent-ink))]/40">•</span>
            </span>
          ))}
        </div>
        <div className="flex animate-marquee whitespace-nowrap" aria-hidden="true">
          {[...Array(20)].map((_, i) => (
            <span 
              key={i} 
              className="mx-6 text-[10px] sm:text-xs font-medium text-[hsl(var(--accent-ink))]/70 tracking-[0.15em] uppercase flex items-center gap-4"
            >
              scroll down
              <span className="text-[hsl(var(--accent-ink))]/40">•</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
});
