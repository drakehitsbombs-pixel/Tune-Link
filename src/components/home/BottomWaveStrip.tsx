import { memo, useRef, useEffect, useState, useCallback } from "react";

interface BottomWaveStripProps {
  prefersReducedMotion: boolean;
}

export const BottomWaveStrip = memo(function BottomWaveStrip({ 
  prefersReducedMotion 
}: BottomWaveStripProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const [isVisible, setIsVisible] = useState(true);
  const barPhases = useRef<number[]>([]);
  const barSpeeds = useRef<number[]>([]);
  const dimensionsRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  // Handle visibility change to pause animation when tab is hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsVisible(document.visibilityState === "visible");
    };
    
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  const initializeBars = useCallback((count: number) => {
    barPhases.current = Array.from({ length: count }, () => Math.random() * Math.PI * 2);
    barSpeeds.current = Array.from({ length: count }, () => 0.8 + Math.random() * 0.6);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let lastTime = 0;
    const targetFPS = 20;
    const frameInterval = 1000 / targetFPS;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.getBoundingClientRect();
      
      dimensionsRef.current = { width: rect.width, height: rect.height };
      
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      
      const barWidth = 2;
      const barGap = 4;
      const paddingX = 16;
      const availableWidth = rect.width - (paddingX * 2);
      const maxBars = Math.floor(availableWidth / (barWidth + barGap));
      const barCount = Math.max(60, Math.min(100, maxBars));
      
      if (barPhases.current.length !== barCount) {
        initializeBars(barCount);
      }
    };

    resizeCanvas();
    
    let resizeTimeout: number;
    const debouncedResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(resizeCanvas, 100);
    };
    window.addEventListener("resize", debouncedResize);

    const drawEQ = (time: number) => {
      if (!isVisible) {
        animationRef.current = requestAnimationFrame(drawEQ);
        return;
      }

      if (time - lastTime < frameInterval) {
        animationRef.current = requestAnimationFrame(drawEQ);
        return;
      }
      lastTime = time;

      const { width, height } = dimensionsRef.current;
      if (width === 0) {
        animationRef.current = requestAnimationFrame(drawEQ);
        return;
      }

      // Clear with accent color
      ctx.fillStyle = "hsl(190, 100%, 50%)";
      ctx.fillRect(0, 0, width, height);

      const paddingY = 10;
      const barWidth = 2;
      const barGap = 4;
      const barCount = barPhases.current.length;
      
      const totalBarsWidth = barCount * barWidth + (barCount - 1) * barGap;
      const startX = (width - totalBarsWidth) / 2;
      
      const maxBarHeight = height - (paddingY * 2);
      const minBarHeight = maxBarHeight * 0.15;
      
      ctx.fillStyle = "rgba(0, 0, 0, 0.30)";

      const timeSeconds = time * 0.001;

      ctx.beginPath();
      
      for (let i = 0; i < barCount; i++) {
        const x = startX + i * (barWidth + barGap);
        
        const phase = barPhases.current[i];
        const speed = barSpeeds.current[i];
        
        // Simple passive wave animation
        const wave1 = Math.sin(timeSeconds * 1.2 * speed + phase) * 0.45 + 0.5;
        const wave2 = Math.sin(timeSeconds * 0.7 * speed + phase * 1.5 + 0.5) * 0.35 + 0.5;
        
        const normalizedPos = i / (barCount - 1);
        const envelope = 0.6 + 0.4 * Math.sin(normalizedPos * Math.PI);
        
        const combinedWave = ((wave1 + wave2) / 2) * envelope;
        const barHeight = minBarHeight + combinedWave * (maxBarHeight - minBarHeight);
        
        const y = paddingY + (maxBarHeight - barHeight) / 2;
        
        ctx.rect(x, y, barWidth, barHeight);
      }
      
      ctx.fill();

      animationRef.current = requestAnimationFrame(drawEQ);
    };

    animationRef.current = requestAnimationFrame(drawEQ);

    return () => {
      cancelAnimationFrame(animationRef.current);
      clearTimeout(resizeTimeout);
      window.removeEventListener("resize", debouncedResize);
    };
  }, [prefersReducedMotion, isVisible, initializeBars]);

  const renderStaticBars = useCallback(() => {
    const bars = [];
    const barCount = 80;
    for (let i = 0; i < barCount; i++) {
      const normalizedPos = i / (barCount - 1);
      const envelope = 0.6 + 0.4 * Math.sin(normalizedPos * Math.PI);
      const wave = Math.sin(i * 0.15) * 0.3 + 0.5;
      const height = 15 + wave * envelope * 50;
      bars.push(
        <div
          key={i}
          className="w-[2px] bg-black/30"
          style={{ height: `${height}%` }}
        />
      );
    }
    return bars;
  }, []);

  return (
    <div className="flex-shrink-0 w-full h-12 sm:h-14 bg-[hsl(var(--accent))] relative overflow-hidden rounded-b-2xl sm:rounded-b-3xl">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ opacity: prefersReducedMotion ? 0 : 1 }}
      />
      
      {prefersReducedMotion && (
        <div 
          className="absolute inset-0 flex items-center justify-center gap-1"
          style={{ padding: '10px 16px' }}
        >
          {renderStaticBars()}
        </div>
      )}
      
      <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
        <span className="nav-link text-[9px] sm:text-[10px] text-[hsl(var(--accent-ink))]/60 tracking-[0.15em] bg-[hsl(var(--accent))]/80 px-3 py-1 rounded-full">
          SCROLL DOWN
        </span>
      </div>
    </div>
  );
});
