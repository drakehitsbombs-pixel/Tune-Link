import { useState, useCallback, MouseEvent, useRef, useEffect } from "react";
import { ZoomRange, ZOOM_PRESETS } from "./GraphControls";
import { PinnedMarker } from "./InspectMarkers";
import { GraphDataPoint } from "@/hooks/useFrequencyGraph";

interface UseGraphInteractionOptions {
  data: GraphDataPoint[];
  chartDimensions: { left: number; width: number; top: number; height: number } | null;
}

interface DragState {
  isDragging: boolean;
  startX: number;
  startFreq: number;
  currentX: number;
  currentFreq: number;
}

interface HoverData {
  freq: number;
  values: Record<string, number>;
  x: number;
  y: number;
}

export function useGraphInteraction({ data, chartDimensions }: UseGraphInteractionOptions) {
  const [inspectMode, setInspectMode] = useState(false);
  const [showRegionLabels, setShowRegionLabels] = useState(false);
  const [currentZoom, setCurrentZoom] = useState<ZoomRange>(ZOOM_PRESETS.full);
  const [pinnedMarkers, setPinnedMarkers] = useState<PinnedMarker[]>([]);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [hoverData, setHoverData] = useState<HoverData | null>(null);
  
  // RAF refs for smooth hover updates
  const rafRef = useRef<number>();
  const pendingHoverRef = useRef<HoverData | null>(null);

  // Cleanup RAF on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const hasCustomZoom = currentZoom.label !== ZOOM_PRESETS.full.label;

  // Convert pixel X to frequency (log scale)
  const pixelToFreq = useCallback(
    (pixelX: number): number => {
      if (!chartDimensions) return 20;
      
      const { left, width } = chartDimensions;
      const relativeX = Math.max(0, Math.min(1, (pixelX - left) / width));
      
      const logMin = Math.log10(currentZoom.min);
      const logMax = Math.log10(currentZoom.max);
      const logFreq = logMin + relativeX * (logMax - logMin);
      
      return Math.pow(10, logFreq);
    },
    [chartDimensions, currentZoom]
  );

  // Convert frequency to pixel X
  const freqToPixel = useCallback(
    (freq: number): number => {
      if (!chartDimensions) return 0;
      
      const { left, width } = chartDimensions;
      const logMin = Math.log10(currentZoom.min);
      const logMax = Math.log10(currentZoom.max);
      const logFreq = Math.log10(freq);
      
      const relativeX = (logFreq - logMin) / (logMax - logMin);
      return left + relativeX * width;
    },
    [chartDimensions, currentZoom]
  );

  // Find closest data point to a frequency
  const findClosestDataPoint = useCallback(
    (freq: number): GraphDataPoint | null => {
      if (data.length === 0) return null;
      
      let closest = data[0];
      let minDiff = Math.abs(Math.log10(data[0].freq) - Math.log10(freq));
      
      for (const point of data) {
        const diff = Math.abs(Math.log10(point.freq) - Math.log10(freq));
        if (diff < minDiff) {
          minDiff = diff;
          closest = point;
        }
      }
      
      return closest;
    },
    [data]
  );

  // Handle click in inspect mode
  const handleChartClick = useCallback(
    (e: MouseEvent) => {
      if (!inspectMode || !chartDimensions) return;
      
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const freq = pixelToFreq(x);
      const dataPoint = findClosestDataPoint(freq);
      
      if (dataPoint) {
        const values: Record<string, number> = {};
        Object.keys(dataPoint).forEach((key) => {
          if (key !== "freq" && key !== "logFreq") {
            values[key] = dataPoint[key];
          }
        });

        const marker: PinnedMarker = {
          id: `${Date.now()}-${Math.random()}`,
          freq: dataPoint.freq,
          values,
          x: freqToPixel(dataPoint.freq),
          y: chartDimensions.top + chartDimensions.height / 2,
        };

        setPinnedMarkers((prev) => [...prev, marker]);
      }
    },
    [inspectMode, chartDimensions, pixelToFreq, findClosestDataPoint, freqToPixel]
  );

  // Handle mouse move for hover data with RAF for smooth updates
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!chartDimensions) return;
      
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      // Check if within chart area
      const { left, width, top, height } = chartDimensions;
      if (x < left || x > left + width || y < top || y > top + height) {
        pendingHoverRef.current = null;
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
        }
        setHoverData(null);
        return;
      }
      
      const freq = pixelToFreq(x);
      const dataPoint = findClosestDataPoint(freq);
      
      if (dataPoint) {
        const values: Record<string, number> = {};
        Object.keys(dataPoint).forEach((key) => {
          if (key !== "freq" && key !== "logFreq") {
            values[key] = dataPoint[key];
          }
        });
        
        // Store pending hover data
        pendingHoverRef.current = {
          freq: dataPoint.freq,
          values,
          x,
          y,
        };
        
        // Use RAF to batch hover updates and prevent flicker
        if (!rafRef.current) {
          rafRef.current = requestAnimationFrame(() => {
            rafRef.current = undefined;
            if (pendingHoverRef.current) {
              setHoverData(pendingHoverRef.current);
            }
          });
        }
      }
    },
    [chartDimensions, pixelToFreq, findClosestDataPoint]
  );

  // Drag to zoom handlers
  const handleDragStart = useCallback(
    (e: MouseEvent) => {
      if (inspectMode || !chartDimensions) return;
      
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = e.clientX - rect.left;
      const freq = pixelToFreq(x);
      
      setDragState({
        isDragging: true,
        startX: x,
        startFreq: freq,
        currentX: x,
        currentFreq: freq,
      });
    },
    [inspectMode, chartDimensions, pixelToFreq]
  );

  const handleDragMove = useCallback(
    (e: MouseEvent) => {
      if (!dragState?.isDragging || !chartDimensions) return;
      
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = e.clientX - rect.left;
      const freq = pixelToFreq(x);
      
      setDragState((prev) =>
        prev ? { ...prev, currentX: x, currentFreq: freq } : null
      );
    },
    [dragState, chartDimensions, pixelToFreq]
  );

  const handleDragEnd = useCallback(() => {
    if (!dragState?.isDragging) return;
    
    const minFreq = Math.min(dragState.startFreq, dragState.currentFreq);
    const maxFreq = Math.max(dragState.startFreq, dragState.currentFreq);
    
    // Only zoom if drag distance is significant
    const dragDistance = Math.abs(dragState.currentX - dragState.startX);
    if (dragDistance > 20) {
      setCurrentZoom({
        min: Math.max(20, minFreq),
        max: Math.min(20000, maxFreq),
        label: "Custom",
      });
    }
    
    setDragState(null);
  }, [dragState]);

  const handleRemoveMarker = useCallback((id: string) => {
    setPinnedMarkers((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const handleResetZoom = useCallback(() => {
    setCurrentZoom(ZOOM_PRESETS.full);
  }, []);

  const handleZoomChange = useCallback((zoom: ZoomRange) => {
    setCurrentZoom(zoom);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setHoverData(null);
    if (dragState?.isDragging) {
      setDragState(null);
    }
  }, [dragState]);

  return {
    inspectMode,
    setInspectMode,
    showRegionLabels,
    setShowRegionLabels,
    currentZoom,
    hasCustomZoom,
    pinnedMarkers,
    dragState,
    hoverData,
    handleChartClick,
    handleMouseMove,
    handleDragStart,
    handleDragMove,
    handleDragEnd,
    handleMouseLeave,
    handleRemoveMarker,
    handleResetZoom,
    handleZoomChange,
  };
}
