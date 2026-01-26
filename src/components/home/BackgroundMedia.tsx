import { memo, useState, useEffect, useRef, lazy, Suspense } from "react";

interface BackgroundMediaProps {
  prefersReducedMotion: boolean;
}

// Lazy load the video component for performance
const VideoBackground = memo(function VideoBackground({ 
  onLoaded 
}: { 
  onLoaded: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);

  // Lazy load video source
  useEffect(() => {
    import("@/assets/hero-background.mp4").then((module) => {
      setVideoSrc(module.default);
    });
  }, []);

  // Pause video when not visible for performance
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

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
  }, [videoSrc]);

  // Also pause on visibility change
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleVisibility = () => {
      if (document.hidden) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [videoSrc]);

  if (!videoSrc) return null;

  return (
    <video
      ref={videoRef}
      autoPlay
      loop
      muted
      playsInline
      onLoadedData={onLoaded}
      className="absolute inset-0 w-full h-full object-cover transition-opacity duration-1000"
      style={{ 
        filter: 'blur(8px) brightness(0.4)',
        transform: 'translateZ(0) scale(1.1)',
      }}
    >
      <source src={videoSrc} type="video/mp4" />
    </video>
  );
});

export const BackgroundMedia = memo(function BackgroundMedia({ 
  prefersReducedMotion 
}: BackgroundMediaProps) {
  const [videoLoaded, setVideoLoaded] = useState(false);

  return (
    <div className="fixed inset-0 z-0">
      {/* Static fallback */}
      <div className="absolute inset-0 bg-[hsl(var(--bg-video-fallback))]" />
      
      {/* Video - blurred and darkened, lazy loaded */}
      {!prefersReducedMotion && (
        <div className={`absolute inset-0 transition-opacity duration-1000 ${videoLoaded ? "opacity-100" : "opacity-0"}`}>
          <VideoBackground onLoaded={() => setVideoLoaded(true)} />
        </div>
      )}
      
      {/* Extra dark overlay for contrast */}
      <div className="absolute inset-0 bg-black/40" />
    </div>
  );
});
