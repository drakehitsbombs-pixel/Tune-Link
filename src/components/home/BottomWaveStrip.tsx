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
  const mousePos = useRef<{ x: number; y: number } | null>(null);
  const smoothMouseX = useRef<number | null>(null);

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
    barSpeeds.current = Array.from({ length: count }, () => 0.8 + Math.random() * 0.6); // 0.8-1.4x speed variation
  }, []);

  // Mouse tracking
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mousePos.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    };

    const handleMouseLeave = () => {
      mousePos.current = null;
    };

    canvas.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReducedMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let lastTime = 0;
    const targetFPS = 30;
    const frameInterval = 1000 / targetFPS;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2); // Cap DPR for performance
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      
      // Calculate bar count: 80-140 based on width
      const barWidth = 2;
      const barGap = 3;
      const paddingX = 16;
      const availableWidth = rect.width - (paddingX * 2);
      const maxBars = Math.floor(availableWidth / (barWidth + barGap));
      const barCount = Math.max(80, Math.min(140, maxBars));
      
      if (barPhases.current.length !== barCount) {
        initializeBars(barCount);
      }
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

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

      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      ctx.clearRect(0, 0, width, height);

      // Layout constants
      const paddingX = 16;
      const paddingY = 10;
      const barWidth = 2;
      const barGap = 3;
      const barCount = barPhases.current.length;
      
      // Calculate total width of all bars
      const totalBarsWidth = barCount * barWidth + (barCount - 1) * barGap;
      const startX = (width - totalBarsWidth) / 2; // Center the bars
      
      const maxBarHeight = height - (paddingY * 2);
      const minBarHeight = maxBarHeight * 0.15;
      
      // Near-black with 25-40% opacity
      ctx.fillStyle = "rgba(0, 0, 0, 0.32)";

      const timeSeconds = time * 0.001;

      // Smooth mouse X interpolation for fluid effect
      const targetMouseX = mousePos.current?.x ?? null;
      if (targetMouseX !== null) {
        if (smoothMouseX.current === null) {
          smoothMouseX.current = targetMouseX;
        } else {
          // Lerp toward target position
          smoothMouseX.current += (targetMouseX - smoothMouseX.current) * 0.15;
        }
      } else {
        // Fade out smoothly when mouse leaves
        smoothMouseX.current = null;
      }

      // Mouse influence radius (in pixels)
      const mouseRadius = 80;

      for (let i = 0; i < barCount; i++) {
        const x = startX + i * (barWidth + barGap);
        const barCenterX = x + barWidth / 2;
        
        // Multiple sine waves for organic "audio meter" motion
        const phase = barPhases.current[i];
        const speed = barSpeeds.current[i];
        
        // Primary wave (slow, smooth)
        const wave1 = Math.sin(timeSeconds * 1.2 * speed + phase) * 0.4 + 0.5;
        // Secondary wave (different frequency for variation)
        const wave2 = Math.sin(timeSeconds * 0.7 * speed + phase * 1.5 + 0.5) * 0.3 + 0.5;
        // Tertiary wave (adds subtle complexity)
        const wave3 = Math.sin(timeSeconds * 2.1 * speed + phase * 0.8 + 1.2) * 0.15 + 0.5;
        
        // Position-based amplitude envelope (higher in center)
        const normalizedPos = i / (barCount - 1);
        const envelope = 0.6 + 0.4 * Math.sin(normalizedPos * Math.PI);
        
        // Mouse proximity boost
        let mouseBoost = 0;
        if (smoothMouseX.current !== null) {
          const distance = Math.abs(barCenterX - smoothMouseX.current);
          if (distance < mouseRadius) {
            // Smooth falloff using cosine curve
            const proximity = 1 - (distance / mouseRadius);
            mouseBoost = proximity * proximity * 0.6; // Quadratic falloff, max 60% boost
          }
        }
        
        const combinedWave = ((wave1 + wave2 + wave3) / 3) * envelope;
        const baseHeight = minBarHeight + combinedWave * (maxBarHeight - minBarHeight);
        const barHeight = Math.min(maxBarHeight, baseHeight + mouseBoost * maxBarHeight);
        
        // Center bars vertically
        const y = paddingY + (maxBarHeight - barHeight) / 2;
        
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 1);
        ctx.fill();
      }

      animationRef.current = requestAnimationFrame(drawEQ);
    };

    animationRef.current = requestAnimationFrame(drawEQ);

    return () => {
      cancelAnimationFrame(animationRef.current);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [prefersReducedMotion, isVisible, initializeBars]);

  // Static pattern for reduced motion
  const renderStaticBars = () => {
    const bars = [];
    const barCount = 100;
    for (let i = 0; i < barCount; i++) {
      const normalizedPos = i / (barCount - 1);
      const envelope = 0.6 + 0.4 * Math.sin(normalizedPos * Math.PI);
      const wave = Math.sin(i * 0.15) * 0.3 + 0.5;
      const height = 15 + wave * envelope * 50;
      bars.push(
        <div
          key={i}
          className="w-[2px] rounded-sm"
          style={{ 
            height: `${height}%`,
            backgroundColor: 'rgba(0, 0, 0, 0.28)',
          }}
        />
      );
    }
    return bars;
  };

  return (
    <div 
      className="flex-shrink-0 w-full h-12 sm:h-14 bg-[hsl(var(--accent))] relative overflow-hidden rounded-b-2xl sm:rounded-b-3xl"
    >
      {/* Canvas EQ animation - full width */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ opacity: prefersReducedMotion ? 0 : 1 }}
      />
      
      {/* Static pattern for reduced motion */}
      {prefersReducedMotion && (
        <div 
          className="absolute inset-0 flex items-center justify-center gap-[3px]"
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
