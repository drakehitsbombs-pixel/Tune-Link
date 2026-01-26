import { memo, useState, useEffect, useRef } from "react";
import heroVideo from "@/assets/hero-background.mp4";

interface BackgroundMediaProps {
  prefersReducedMotion: boolean;
}

export const BackgroundMedia = memo(function BackgroundMedia({ 
  prefersReducedMotion 
}: BackgroundMediaProps) {
  const [videoLoaded, setVideoLoaded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Pause video when not visible for performance
  useEffect(() => {
    const video = videoRef.current;
    if (!video || prefersReducedMotion) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  // Also pause on visibility change
  useEffect(() => {
    const video = videoRef.current;
    if (!video || prefersReducedMotion) return;

    const handleVisibility = () => {
      if (document.hidden) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [prefersReducedMotion]);

  return (
    <div className="fixed inset-0 z-0">
      {/* Static fallback - uses CSS variable */}
      <div className="absolute inset-0 bg-[hsl(var(--bg-video-fallback))]" />
      
      {/* Video - blurred texture, lower quality for performance */}
      {!prefersReducedMotion && (
        <video
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          onLoadedData={() => setVideoLoaded(true)}
          className={`absolute inset-0 w-full h-full object-cover blur-sm scale-105 transition-opacity duration-1000 ${
            videoLoaded ? "opacity-40" : "opacity-0"
          }`}
          style={{ 
            // Reduce compositing cost
            transform: 'translateZ(0) scale(1.05)',
          }}
        >
          <source src={heroVideo} type="video/mp4" />
        </video>
      )}
      
      {/* Dark overlay - uses CSS variable */}
      <div className="absolute inset-0 bg-[hsl(var(--bg-video-overlay))]" />
    </div>
  );
});
