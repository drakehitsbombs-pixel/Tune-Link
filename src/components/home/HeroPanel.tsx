import { memo } from "react";
import { TopNav } from "./TopNav";
import { BrandLockup } from "./BrandLockup";
import { BottomWaveStrip } from "./BottomWaveStrip";

export const HeroPanel = memo(function HeroPanel() {
  return (
    <div 
      className="relative w-full max-w-4xl mx-auto bg-[hsl(var(--panel-bg))] flex flex-col rounded-xl overflow-hidden"
      style={{
        height: 'clamp(360px, 55vh, 520px)',
      }}
    >
      {/* Hero content grid */}
      <div className="flex flex-col h-full">
        {/* Navigation row */}
        <div className="flex-shrink-0 px-5 sm:px-8 md:px-12 py-5 sm:py-6">
          <TopNav />
        </div>

        {/* Main content - optically centered */}
        <div className="flex-1 flex flex-col items-center justify-center px-5 sm:px-8 md:px-12 -mt-2 sm:-mt-4">
          <BrandLockup />
        </div>

        {/* Bottom spacer */}
        <div className="flex-shrink-0 h-6 sm:h-8" />
        
        {/* Bottom marquee strip */}
        <BottomWaveStrip />
      </div>
    </div>
  );
});
