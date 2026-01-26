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
  const mousePos = useRef<number | null>(null);
  const smoothMouseX = useRef<number | null>(null);
  const dimensionsRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const lastMouseUpdate = useRef<number>(0);

  // Handle visibility change to pause animation when tab is hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsVisible(document.visibilityState === "visible");
    };
    
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  const initializeBars = useCallback((count: number) => {
    // Initialize phases and speeds for smooth, varied animation
    barPhases.current = Array.from({ length: count }, () => Math.random() * Math.PI * 2);
    barSpeeds.current = Array.from({ length: count }, () => 0.8 + Math.random() * 0.6);
  }, []);

  // Throttled mouse tracking - only update every 50ms
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      const now = performance.now();
      // Throttle to 20 updates per second max
      if (now - lastMouseUpdate.current < 50) return;
      lastMouseUpdate.current = now;
      
      const rect = canvas.getBoundingClientRect();
      mousePos.current = e.clientX - rect.left;
    };

    const handleMouseLeave = () => {
      mousePos.current = null;
    };

    // Use passive event listeners for better scroll performance
    canvas.addEventListener("mousemove", handleMouseMove, { passive: true });
    canvas.addEventListener("mouseleave", handleMouseLeave, { passive: true });

    return () => {
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let lastTime = 0;
    // Reduced to 20 FPS for better performance
    const targetFPS = 20;
    const frameInterval = 1000 / targetFPS;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5); // Cap DPR more aggressively
      const rect = canvas.getBoundingClientRect();
      
      // Cache dimensions to avoid getBoundingClientRect in animation loop
      dimensionsRef.current = { width: rect.width, height: rect.height };
      
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      
      // Calculate bar count: 60-100 based on width (reduced from 80-140)
      const barWidth = 2;
      const barGap = 4; // Increased gap to reduce bar count
      const paddingX = 16;
      const availableWidth = rect.width - (paddingX * 2);
      const maxBars = Math.floor(availableWidth / (barWidth + barGap));
      const barCount = Math.max(60, Math.min(100, maxBars));
      
      if (barPhases.current.length !== barCount) {
        initializeBars(barCount);
      }
    };

    resizeCanvas();
    
    // Debounce resize handler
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

      // Throttle to target FPS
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

      // Clear with accent color (since alpha: false)
      ctx.fillStyle = "hsl(190, 100%, 50%)";
      ctx.fillRect(0, 0, width, height);

      // Layout constants
      const paddingY = 10;
      const barWidth = 2;
      const barGap = 4;
      const barCount = barPhases.current.length;
      
      // Calculate total width of all bars
      const totalBarsWidth = barCount * barWidth + (barCount - 1) * barGap;
      const startX = (width - totalBarsWidth) / 2;
      
      const maxBarHeight = height - (paddingY * 2);
      const minBarHeight = maxBarHeight * 0.15;
      
      // Near-black with opacity
      ctx.fillStyle = "rgba(0, 0, 0, 0.30)";

      const timeSeconds = time * 0.001;

      // Smooth mouse X interpolation
      const targetMouseX = mousePos.current;
      if (targetMouseX !== null) {
        if (smoothMouseX.current === null) {
          smoothMouseX.current = targetMouseX;
        } else {
          smoothMouseX.current += (targetMouseX - smoothMouseX.current) * 0.1;
        }
      } else if (smoothMouseX.current !== null) {
        // Gradually fade out
        smoothMouseX.current = null;
      }

      const mouseRadius = 80;

      // Begin a single path for all bars (batch rendering)
      ctx.beginPath();
      
      for (let i = 0; i < barCount; i++) {
        const x = startX + i * (barWidth + barGap);
        const barCenterX = x + barWidth / 2;
        
        const phase = barPhases.current[i];
        const speed = barSpeeds.current[i];
        
        // Simplified wave calculation (2 waves instead of 3)
        const wave1 = Math.sin(timeSeconds * 1.2 * speed + phase) * 0.45 + 0.5;
        const wave2 = Math.sin(timeSeconds * 0.7 * speed + phase * 1.5 + 0.5) * 0.35 + 0.5;
        
        // Position-based amplitude envelope
        const normalizedPos = i / (barCount - 1);
        const envelope = 0.6 + 0.4 * Math.sin(normalizedPos * Math.PI);
        
        // Mouse proximity boost
        let mouseBoost = 0;
        if (smoothMouseX.current !== null) {
          const distance = Math.abs(barCenterX - smoothMouseX.current);
          if (distance < mouseRadius) {
            const proximity = 1 - (distance / mouseRadius);
            mouseBoost = proximity * proximity * 0.5;
          }
        }
        
        const combinedWave = ((wave1 + wave2) / 2) * envelope;
        const baseHeight = minBarHeight + combinedWave * (maxBarHeight - minBarHeight);
        const barHeight = Math.min(maxBarHeight, baseHeight + mouseBoost * maxBarHeight);
        
        const y = paddingY + (maxBarHeight - barHeight) / 2;
        
        // Use simple rect instead of roundRect for performance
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

  // Static pattern for reduced motion - simplified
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
    <div 
      className="flex-shrink-0 w-full h-12 sm:h-14 bg-[hsl(var(--accent))] relative overflow-hidden rounded-b-2xl sm:rounded-b-3xl"
    >
      {/* Canvas EQ animation - full width */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ 
          opacity: prefersReducedMotion ? 0 : 1,
          willChange: 'auto', // Let browser decide
        }}
      />
      
      {/* Static pattern for reduced motion */}
      {prefersReducedMotion && (
        <div 
          className="absolute inset-0 flex items-center justify-center gap-1"
          style={{ padding: '10px 16px' }}
        >
          {renderStaticBars()}
        </div>
      )}
      
      {/* Centered "SCROLL DOWN" label */}
      <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
        <span className="nav-link text-[9px] sm:text-[10px] text-[hsl(var(--accent-ink))]/60 tracking-[0.15em] bg-[hsl(var(--accent))]/80 px-3 py-1 rounded-full">
          SCROLL DOWN
        </span>
      </div>
    </div>
  );
});
