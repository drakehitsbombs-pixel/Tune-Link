import { memo } from "react";
import { TopNav } from "./TopNav";
import { BrandLockup } from "./BrandLockup";
import { BottomWaveStrip } from "./BottomWaveStrip";

interface HeroPanelProps {
  prefersReducedMotion: boolean;
}

export const HeroPanel = memo(function HeroPanel({ 
  prefersReducedMotion 
}: HeroPanelProps) {
  return (
    <div 
      className="relative bg-[hsl(var(--panel-bg))] overflow-hidden flex flex-col rounded-2xl sm:rounded-3xl w-full max-w-[1400px] mx-auto"
      style={{
        height: 'clamp(480px, 84vh, 900px)',
      }}
    >
      {/* Stage container with consistent padding */}
      <div className="flex flex-col h-full px-5 sm:px-8 md:px-16">
        {/* Navigation - fixed height with consistent spacing */}
        <div className="flex-shrink-0 py-6">
          <TopNav />
        </div>

        {/* Main content area - flex-1 centers the lockup vertically */}
        <div className="flex-1 flex flex-col items-center justify-center min-h-0">
          <BrandLockup />
        </div>

        {/* Spacer for visual balance with bottom strip */}
        <div className="flex-shrink-0 h-12 sm:h-16" />
      </div>
      
      {/* Bottom wave strip - outside padding for full bleed */}
      <div className="flex-shrink-0">
        <BottomWaveStrip prefersReducedMotion={prefersReducedMotion} />
      </div>
    </div>
  );
});
