import { memo, useState, useEffect } from "react";
import heroVideo from "@/assets/hero-background.mp4";

interface BackgroundMediaProps {
  prefersReducedMotion: boolean;
}

export const BackgroundMedia = memo(function BackgroundMedia({ 
  prefersReducedMotion 
}: BackgroundMediaProps) {
  const [videoLoaded, setVideoLoaded] = useState(false);

  return (
    <div className="fixed inset-0 z-0">
      {/* Static fallback - uses CSS variable */}
      <div className="absolute inset-0 bg-[hsl(var(--bg-video-fallback))]" />
      
      {/* Video - blurred texture */}
      {!prefersReducedMotion && (
        <video
          autoPlay
          loop
          muted
          playsInline
          onLoadedData={() => setVideoLoaded(true)}
          className={`absolute inset-0 w-full h-full object-cover blur-sm scale-105 transition-opacity duration-1000 ${
            videoLoaded ? "opacity-50" : "opacity-0"
          }`}
        >
          <source src={heroVideo} type="video/mp4" />
        </video>
      )}
      
      {/* Dark overlay - uses CSS variable */}
      <div className="absolute inset-0 bg-[hsl(var(--bg-video-overlay))]" />
    </div>
  );
});
