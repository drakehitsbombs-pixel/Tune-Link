import { memo, useRef, useEffect, useState } from "react";

interface BottomWaveStripProps {
  prefersReducedMotion: boolean;
}

export const BottomWaveStrip = memo(function BottomWaveStrip({ 
  prefersReducedMotion 
}: BottomWaveStripProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    // Handle visibility change to pause animation when tab is hidden
    const handleVisibilityChange = () => {
      setIsVisible(document.visibilityState === "visible");
    };
    
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let lastTime = 0;
    const targetFPS = 30;
    const frameInterval = 1000 / targetFPS;

    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const drawWave = (time: number) => {
      if (!isVisible) {
        animationRef.current = requestAnimationFrame(drawWave);
        return;
      }

      // Throttle to target FPS
      if (time - lastTime < frameInterval) {
        animationRef.current = requestAnimationFrame(drawWave);
        return;
      }
      lastTime = time;

      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      ctx.clearRect(0, 0, width, height);

      // Wave settings
      const barCount = Math.floor(width / 6);
      const barWidth = 2;
      const barGap = 4;
      const maxHeight = height * 0.6;
      const minHeight = height * 0.15;

      ctx.fillStyle = "rgba(0, 0, 0, 0.25)";

      for (let i = 0; i < barCount; i++) {
        const x = i * (barWidth + barGap);
        
        // Create wave pattern using multiple sine waves
        const wave1 = Math.sin((i * 0.15) + (time * 0.002)) * 0.5 + 0.5;
        const wave2 = Math.sin((i * 0.08) + (time * 0.0015) + 1) * 0.3 + 0.5;
        const wave3 = Math.sin((i * 0.2) + (time * 0.003) + 2) * 0.2 + 0.5;
        
        const combinedWave = (wave1 + wave2 + wave3) / 3;
        const barHeight = minHeight + (combinedWave * (maxHeight - minHeight));
        
        const y = (height - barHeight) / 2;
        
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 1);
        ctx.fill();
      }

      animationRef.current = requestAnimationFrame(drawWave);
    };

    animationRef.current = requestAnimationFrame(drawWave);

    return () => {
      cancelAnimationFrame(animationRef.current);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [prefersReducedMotion, isVisible]);

  return (
    <div 
      className="flex-shrink-0 w-full h-9 sm:h-11 bg-[hsl(var(--accent))] relative overflow-hidden rounded-b-2xl sm:rounded-b-3xl"
    >
      {/* Canvas wave animation */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ opacity: prefersReducedMotion ? 0 : 1 }}
      />
      
      {/* Static wave for reduced motion */}
      {prefersReducedMotion && (
        <div className="absolute inset-0 flex items-center justify-center gap-1">
          {[...Array(40)].map((_, i) => (
            <div
              key={i}
              className="w-[2px] bg-[hsl(var(--accent-ink))]/20 rounded-full"
              style={{ 
                height: `${20 + Math.sin(i * 0.3) * 15}%`,
              }}
            />
          ))}
        </div>
      )}
      
      {/* Subtle label on left - aligned with panel padding */}
      <div 
        className="absolute top-1/2 -translate-y-1/2 z-10"
        style={{ left: 'clamp(24px, 4vw, 48px)' }}
      >
        <span className="nav-link text-[9px] sm:text-[10px] text-[hsl(var(--accent-ink))]/50 tracking-[0.15em]">
          SCROLL DOWN
        </span>
      </div>
    </div>
  );
});
