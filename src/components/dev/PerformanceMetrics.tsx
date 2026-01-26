import { useState, useEffect, useRef, useCallback, memo } from "react";
import { Button } from "@/components/ui/button";
import { Activity, X, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface PerformanceData {
  pageLoad: number | null;
  modelsLoaded: number | null;
  filterTime: number | null;
  graphRenderTime: number | null;
  renderCount: number;
  lastRender: number;
}

const STORAGE_KEY = "tunelink-perf-enabled";

// Global performance tracker
class PerformanceTracker {
  private static instance: PerformanceTracker;
  private listeners: Set<() => void> = new Set();
  private data: PerformanceData = {
    pageLoad: null,
    modelsLoaded: null,
    filterTime: null,
    graphRenderTime: null,
    renderCount: 0,
    lastRender: 0,
  };

  static getInstance(): PerformanceTracker {
    if (!PerformanceTracker.instance) {
      PerformanceTracker.instance = new PerformanceTracker();
    }
    return PerformanceTracker.instance;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  getData(): PerformanceData {
    return { ...this.data };
  }

  recordPageLoad(time: number): void {
    this.data.pageLoad = time;
    this.notify();
  }

  recordModelsLoaded(count: number): void {
    this.data.modelsLoaded = count;
    this.notify();
  }

  recordFilterTime(time: number): void {
    this.data.filterTime = time;
    this.notify();
  }

  recordGraphRender(time: number): void {
    this.data.graphRenderTime = time;
    this.notify();
  }

  incrementRender(): void {
    this.data.renderCount++;
    this.data.lastRender = performance.now();
    this.notify();
  }

  reset(): void {
    this.data = {
      pageLoad: null,
      modelsLoaded: null,
      filterTime: null,
      graphRenderTime: null,
      renderCount: 0,
      lastRender: 0,
    };
    this.notify();
  }
}

export const perfTracker = PerformanceTracker.getInstance();

// Hook to use performance tracker
export function usePerformanceTracker() {
  const [data, setData] = useState<PerformanceData>(perfTracker.getData());

  useEffect(() => {
    return perfTracker.subscribe(() => {
      setData(perfTracker.getData());
    });
  }, []);

  return data;
}

// Utility to measure and record time
export function measureTime<T>(fn: () => T, recorder: (time: number) => void): T {
  const start = performance.now();
  const result = fn();
  const end = performance.now();
  recorder(end - start);
  return result;
}

// Async version
export async function measureTimeAsync<T>(
  fn: () => Promise<T>,
  recorder: (time: number) => void
): Promise<T> {
  const start = performance.now();
  const result = await fn();
  const end = performance.now();
  recorder(end - start);
  return result;
}

// Performance Metrics Panel Component
export const PerformanceMetricsPanel = memo(function PerformanceMetricsPanel() {
  const [isOpen, setIsOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(STORAGE_KEY) === "true";
  });
  const data = usePerformanceTracker();
  const [fps, setFps] = useState<number>(0);
  const frameRef = useRef<number>(0);
  const lastFrameTime = useRef<number>(performance.now());
  const frameCount = useRef<number>(0);

  // FPS counter
  useEffect(() => {
    if (!isOpen) return;

    let animationId: number;
    const measureFps = () => {
      frameCount.current++;
      const now = performance.now();
      const elapsed = now - lastFrameTime.current;

      if (elapsed >= 1000) {
        setFps(Math.round((frameCount.current * 1000) / elapsed));
        frameCount.current = 0;
        lastFrameTime.current = now;
      }

      animationId = requestAnimationFrame(measureFps);
    };

    animationId = requestAnimationFrame(measureFps);
    return () => cancelAnimationFrame(animationId);
  }, [isOpen]);

  // Persist open state
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(isOpen));
  }, [isOpen]);

  // Only show in development
  if (import.meta.env.PROD) {
    return null;
  }

  const formatTime = (ms: number | null) => {
    if (ms === null) return "—";
    if (ms < 1) return "<1ms";
    return `${ms.toFixed(1)}ms`;
  };

  return (
    <>
      {/* Toggle Button */}
      <Button
        variant="outline"
        size="icon"
        className={cn(
          "fixed bottom-4 left-16 z-[100] h-10 w-10 rounded-full shadow-lg",
          "bg-card/95 backdrop-blur-sm border-border/50",
          "hover:bg-card hover:border-primary/50",
          isOpen && "bg-green-600 text-white hover:bg-green-700"
        )}
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="h-4 w-4" /> : <Activity className="h-4 w-4" />}
      </Button>

      {/* Panel */}
      {isOpen && (
        <div className="fixed bottom-16 left-16 z-[100] w-64 rounded-xl bg-card/95 backdrop-blur-md border border-border/50 shadow-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Activity className="h-4 w-4 text-green-500" />
              Performance
            </h3>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => perfTracker.reset()}
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Reset
            </Button>
          </div>

          <div className="space-y-2 text-xs">
            {/* FPS */}
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">FPS</span>
              <span
                className={cn(
                  "font-mono font-medium",
                  fps >= 55 ? "text-green-500" : fps >= 30 ? "text-yellow-500" : "text-red-500"
                )}
              >
                {fps}
              </span>
            </div>

            {/* Render Count */}
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Render Count</span>
              <span className="font-mono text-foreground">{data.renderCount}</span>
            </div>

            <div className="border-t border-border/50 pt-2 space-y-2">
              {/* Page Load */}
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Page Load</span>
                <span className="font-mono text-foreground">{formatTime(data.pageLoad)}</span>
              </div>

              {/* Models Loaded */}
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Models Loaded</span>
                <span className="font-mono text-foreground">
                  {data.modelsLoaded !== null ? data.modelsLoaded : "—"}
                </span>
              </div>

              {/* Filter Time */}
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Filter Time</span>
                <span
                  className={cn(
                    "font-mono",
                    data.filterTime !== null && data.filterTime > 16
                      ? "text-yellow-500"
                      : "text-foreground"
                  )}
                >
                  {formatTime(data.filterTime)}
                </span>
              </div>

              {/* Graph Render */}
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Graph Render</span>
                <span
                  className={cn(
                    "font-mono",
                    data.graphRenderTime !== null && data.graphRenderTime > 16
                      ? "text-yellow-500"
                      : "text-foreground"
                  )}
                >
                  {formatTime(data.graphRenderTime)}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-border/50">
            <p className="text-[10px] text-muted-foreground">
              Dev-only metrics. Target: &lt;16ms per frame.
            </p>
          </div>
        </div>
      )}
    </>
  );
});
