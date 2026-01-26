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
      }}
    >
      {/* Navigation */}
      <TopNav />

      {/* Gallery space with brand lockup */}
      <div className="flex-1 relative">
        <BrandLockup />
      </div>
      
      {/* Bottom wave strip */}
      <BottomWaveStrip prefersReducedMotion={prefersReducedMotion} />
    </div>
  );
});
