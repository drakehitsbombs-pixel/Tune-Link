import { memo } from "react";
import { TopNav } from "./TopNav";
import { BrandLockup } from "./BrandLockup";
import { BottomWaveStrip } from "./BottomWaveStrip";
import { HeadphoneOverlay } from "./HeadphoneOverlay";

export const HeroPanel = memo(function HeroPanel() {
  return (
    <div 
      className="relative bg-[hsl(var(--panel-bg))] overflow-visible flex flex-col rounded-xl w-full max-w-4xl mx-auto"
      style={{
        height: 'clamp(380px, 60vh, 600px)',
      }}
    >
      {/* Headphone outline wrapping the card */}
      <HeadphoneOverlay />
      
      {/* Stage container with consistent padding */}
      <div className="relative z-10 flex flex-col h-full px-5 sm:px-8 md:px-12 overflow-hidden rounded-xl">
        {/* Navigation - fixed height with consistent spacing */}
        <div className="flex-shrink-0 py-5 sm:py-6">
          <TopNav />
        </div>

        {/* Main content area - flex-1 centers the lockup vertically */}
        <div className="flex-1 flex flex-col items-center justify-center min-h-0">
          <BrandLockup />
        </div>

        {/* Spacer for visual balance with bottom strip */}
        <div className="flex-shrink-0 h-10 sm:h-12" />
      </div>
      
      {/* Bottom wave strip - outside padding for full bleed */}
      <div className="relative z-10 flex-shrink-0">
        <BottomWaveStrip />
      </div>
    </div>
  );
});
