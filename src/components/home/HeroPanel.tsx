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
      className="relative bg-[hsl(var(--panel-bg))] overflow-hidden flex flex-col rounded-2xl sm:rounded-3xl"
      style={{
        width: 'clamp(320px, 86vw, 1400px)',
        height: 'clamp(400px, 84vh, 900px)',
        padding: 'clamp(24px, 4vw, 48px) clamp(24px, 4vw, 48px) 0 clamp(24px, 4vw, 48px)',
      }}
    >
      {/* Navigation - inherits panel padding via parent */}
      <TopNav />

      {/* Gallery space with brand lockup */}
      <div className="flex-1 relative">
        <BrandLockup />
      </div>
      
      {/* Bottom wave strip - full bleed, flush with panel edge */}
      <div className="mt-auto" style={{ margin: '0 clamp(-24px, -4vw, -48px)' }}>
        <BottomWaveStrip prefersReducedMotion={prefersReducedMotion} />
      </div>
    </div>
  );
});
