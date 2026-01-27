import { memo } from "react";
import { TopNav } from "./TopNav";
import { BrandLockup } from "./BrandLockup";
import { BottomWaveStrip } from "./BottomWaveStrip";
import { HeadphoneOverlay } from "./HeadphoneOverlay";

export const HeroPanel = memo(function HeroPanel() {
  return (
    <div className="relative w-full max-w-4xl mx-auto">
      {/* Headphone outline - sits OUTSIDE the card, behind content */}
      <HeadphoneOverlay />
      
      {/* Main card container */}
      <div 
        className="relative z-10 bg-[hsl(var(--panel-bg))] flex flex-col rounded-xl overflow-hidden"
        style={{
          height: 'clamp(380px, 60vh, 600px)',
        }}
      >
        {/* Hero grid - single container for consistent center axis */}
        <div className="flex flex-col h-full">
          {/* Navigation row */}
          <div className="flex-shrink-0 px-5 sm:px-8 md:px-12 py-5 sm:py-6">
            <TopNav />
          </div>

          {/* Main content - optically centered (slightly above true center) */}
          <div className="flex-1 flex flex-col items-center justify-center px-5 sm:px-8 md:px-12 -mt-4 sm:-mt-6">
            <BrandLockup />
          </div>

          {/* Bottom spacer - slightly smaller to push content up */}
          <div className="flex-shrink-0 h-8 sm:h-10" />
          
          {/* Bottom marquee strip */}
          <BottomWaveStrip />
        </div>
      </div>
    </div>
  );
});
