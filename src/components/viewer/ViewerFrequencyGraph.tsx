import { useMemo, useState, useRef, useCallback, useEffect, MouseEvent } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
  ReferenceArea,
} from "recharts";
import { 
  RotateCcw, Crosshair, Eye, EyeOff, GripVertical, Pin, X,
  ZoomIn
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import {
  Tooltip as UITooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// Types
export interface FrequencyPoint {
  freq: number;
  db: number;
}

export interface CurveConfig {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  isTarget?: boolean;
  isDashed?: boolean;
  isGhost?: boolean;
  isDelta?: boolean;
  isCorrected?: boolean;
}

export interface GraphDataPoint {
  freq: number;
  [key: string]: number;
}

export interface ZoomRange {
  min: number;
  max: number;
}

interface ViewerFrequencyGraphProps {
  data: GraphDataPoint[];
  curveConfigs: CurveConfig[];
  yDomain: [number, number];
  isProMode?: boolean;
  showGhostChannels?: boolean;
  onZoomChange?: (zoom: ZoomRange) => void;
}

// Zoom presets
const ZOOM_PRESETS: Record<string, ZoomRange> = {
  full: { min: 20, max: 20000 },
  bass: { min: 20, max: 300 },
  mids: { min: 200, max: 4000 },
  treble: { min: 2000, max: 20000 },
};

// Musical frequency ticks
const FREQ_TICKS_PRO = [20, 30, 50, 80, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 8000, 10000, 15000, 20000];
const FREQ_TICKS_SIMPLE = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];

// Frequency regions for labels
const FREQUENCY_REGIONS = [
  { name: "Sub", start: 20, end: 60, color: "hsl(var(--chart-1))" },
  { name: "Bass", start: 60, end: 250, color: "hsl(var(--chart-2))" },
  { name: "Low-Mid", start: 250, end: 500, color: "hsl(var(--chart-3))" },
  { name: "Mid", start: 500, end: 2000, color: "hsl(var(--chart-4))" },
  { name: "Presence", start: 2000, end: 4000, color: "hsl(var(--chart-5))" },
  { name: "Treble", start: 4000, end: 10000, color: "hsl(var(--primary))" },
  { name: "Air", start: 10000, end: 20000, color: "hsl(var(--muted-foreground))" },
];

// Helper functions
function formatFrequency(freq: number): string {
  if (freq >= 1000) {
    const k = freq / 1000;
    return k % 1 === 0 ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return freq.toString();
}

function getTicksForRange(min: number, max: number, isProMode: boolean): number[] {
  const baseTicks = isProMode ? FREQ_TICKS_PRO : FREQ_TICKS_SIMPLE;
  return baseTicks.filter((tick) => tick >= min && tick <= max);
}

// Pinned marker interface
interface PinnedMarker {
  id: string;
  freq: number;
  values: Record<string, number>;
  x: number;
  y: number;
}

// Custom Tooltip Component
function GraphTooltip({
  active,
  payload,
  curveConfigs,
  inspectMode,
}: {
  active?: boolean;
  payload?: Array<{ dataKey: string; value: number; payload: GraphDataPoint }>;
  curveConfigs: CurveConfig[];
  inspectMode?: boolean;
}) {
  if (!active || !payload || payload.length === 0) return null;

  const freq = payload[0]?.payload?.freq;

  return (
    <div className="bg-card/95 backdrop-blur-md border border-border rounded-lg p-3 shadow-xl">
      <div className="flex items-center gap-2 mb-2 pb-2 border-b border-border">
        <span className="text-sm font-mono font-bold text-primary">
          {formatFrequency(freq)} Hz
        </span>
        {inspectMode && (
          <span className="text-[10px] text-muted-foreground bg-primary/20 px-1.5 py-0.5 rounded">
            Click to pin
          </span>
        )}
      </div>
      <div className="space-y-1.5">
        {payload
          .filter((entry) => {
            const config = curveConfigs.find((c) => c.id === entry.dataKey);
            return config && !config.isGhost;
          })
          .map((entry) => {
            const config = curveConfigs.find((c) => c.id === entry.dataKey);
            if (!config) return null;

            return (
              <div key={entry.dataKey} className="flex items-center gap-2 text-sm">
                <div
                  className="w-4 h-0.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: config.color,
                    borderStyle: config.isDashed ? "dashed" : "solid",
                  }}
                />
                <span className="text-muted-foreground truncate max-w-[100px]">
                  {config.name}
                </span>
                <span className="font-mono font-medium ml-auto text-foreground">
                  {entry.value >= 0 ? "+" : ""}
                  {entry.value.toFixed(1)} dB
                </span>
              </div>
            );
          })}
      </div>
    </div>
  );
}

// Inspect Marker Component
function InspectMarker({
  marker,
  curveConfigs,
  onRemove,
}: {
  marker: PinnedMarker;
  curveConfigs: CurveConfig[];
  onRemove: (id: string) => void;
}) {
  return (
    <div
      className="absolute pointer-events-auto bg-card/95 backdrop-blur-sm border border-primary/50 rounded-lg shadow-lg p-2 z-20"
      style={{
        left: `${marker.x}px`,
        top: `${marker.y}px`,
        transform: "translate(-50%, -100%) translateY(-12px)",
      }}
    >
      <div className="flex items-center gap-2 mb-1.5 pb-1.5 border-b border-border">
        <span className="text-xs font-mono font-semibold text-primary">
          {formatFrequency(marker.freq)} Hz
        </span>
        <button
          onClick={() => onRemove(marker.id)}
          className="ml-auto p-0.5 rounded hover:bg-muted transition-colors"
        >
          <X className="w-3 h-3 text-muted-foreground" />
        </button>
      </div>
      <div className="space-y-0.5">
        {Object.entries(marker.values)
          .filter(([key]) => {
            const config = curveConfigs.find((c) => c.id === key);
            return config && !config.isGhost;
          })
          .map(([key, value]) => {
            const config = curveConfigs.find((c) => c.id === key);
            if (!config) return null;
            return (
              <div key={key} className="flex items-center gap-1.5 text-xs">
                <div
                  className="w-2.5 h-0.5 rounded-full"
                  style={{ backgroundColor: config.color }}
                />
                <span className="font-mono">
                  {value >= 0 ? "+" : ""}
                  {value.toFixed(1)}
                </span>
              </div>
            );
          })}
      </div>
    </div>
  );
}

// Region Labels Component
function RegionLabels({
  zoomMin,
  zoomMax,
  chartWidth,
  chartLeft,
}: {
  zoomMin: number;
  zoomMax: number;
  chartWidth: number;
  chartLeft: number;
}) {
  const visibleRegions = useMemo(() => {
    const logMin = Math.log10(zoomMin);
    const logMax = Math.log10(zoomMax);
    const logRange = logMax - logMin;

    return FREQUENCY_REGIONS.filter(
      (region) => region.end > zoomMin && region.start < zoomMax
    ).map((region) => {
      const clampedStart = Math.max(region.start, zoomMin);
      const clampedEnd = Math.min(region.end, zoomMax);
      const logStart = Math.log10(clampedStart);
      const logEnd = Math.log10(clampedEnd);
      const leftPercent = ((logStart - logMin) / logRange) * 100;
      const widthPercent = ((logEnd - logStart) / logRange) * 100;

      return {
        ...region,
        leftPercent,
        widthPercent,
      };
    });
  }, [zoomMin, zoomMax]);

  return (
    <div
      className="absolute bottom-0 h-5 flex"
      style={{ marginLeft: chartLeft, width: chartWidth }}
    >
      {visibleRegions.map((region) => (
        <div
          key={region.name}
          className="absolute h-full flex items-center justify-center"
          style={{
            left: `${region.leftPercent}%`,
            width: `${region.widthPercent}%`,
            backgroundColor: `${region.color}15`,
          }}
        >
          {region.widthPercent > 8 && (
            <span className="text-[9px] font-medium text-muted-foreground/70 uppercase tracking-wider">
              {region.name}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

// Enhanced Legend Component
function EnhancedLegend({
  curveConfigs,
  visibleCurves,
  soloedCurve,
  onToggleCurve,
  onSoloCurve,
  isProMode,
}: {
  curveConfigs: CurveConfig[];
  visibleCurves: Set<string>;
  soloedCurve: string | null;
  onToggleCurve: (id: string) => void;
  onSoloCurve: (id: string) => void;
  isProMode: boolean;
}) {
  const handleClick = useCallback(
    (e: MouseEvent<HTMLDivElement>, id: string) => {
      if (e.altKey && isProMode) {
        onSoloCurve(id);
      } else {
        onToggleCurve(id);
      }
    },
    [isProMode, onSoloCurve, onToggleCurve]
  );

  return (
    <TooltipProvider delayDuration={400}>
      <div className="flex flex-wrap gap-2 justify-center mt-3">
        {curveConfigs
          .filter((c) => !c.isGhost)
          .map((config) => {
            const isVisible = soloedCurve
              ? soloedCurve === config.id
              : visibleCurves.has(config.id);
            const isSoloed = soloedCurve === config.id;

            return (
              <UITooltip key={config.id}>
                <TooltipTrigger asChild>
                  <div
                    className={cn(
                      "flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium",
                      "transition-all duration-200 border cursor-pointer select-none",
                      isSoloed
                        ? "bg-primary/20 border-primary/50 ring-1 ring-primary/30"
                        : isVisible
                        ? "bg-card border-border hover:border-primary/50"
                        : "bg-muted/30 border-transparent opacity-50 hover:opacity-75"
                    )}
                    onClick={(e) => handleClick(e, config.id)}
                  >
                    <div
                      className={cn(
                        "w-4 h-0.5 rounded-full shrink-0",
                        config.isDashed && "border-dashed border-t-2"
                      )}
                      style={{
                        backgroundColor: config.isDashed ? "transparent" : config.color,
                        borderColor: config.color,
                        opacity: isVisible ? 1 : 0.4,
                      }}
                    />
                    <span className="truncate max-w-[90px]">{config.name}</span>
                    {config.isTarget && (
                      <span className="text-muted-foreground text-[10px]">(ref)</span>
                    )}
                    {!isVisible && !isSoloed && (
                      <EyeOff className="w-3 h-3 text-muted-foreground" />
                    )}
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  <div className="space-y-0.5">
                    <p>Click to {isVisible ? "hide" : "show"}</p>
                    {isProMode && (
                      <p className="text-muted-foreground">Alt+Click to solo</p>
                    )}
                  </div>
                </TooltipContent>
              </UITooltip>
            );
          })}
      </div>
    </TooltipProvider>
  );
}

// Main Graph Component
export function ViewerFrequencyGraph({
  data,
  curveConfigs,
  yDomain,
  isProMode = false,
  showGhostChannels = false,
  onZoomChange,
}: ViewerFrequencyGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // State
  const [inspectMode, setInspectMode] = useState(false);
  const [showRegionLabels, setShowRegionLabels] = useState(isProMode);
  const [currentZoom, setCurrentZoom] = useState<ZoomRange>(ZOOM_PRESETS.full);
  const [visibleCurves, setVisibleCurves] = useState<Set<string>>(
    () => new Set(curveConfigs.map((c) => c.id))
  );
  const [soloedCurve, setSoloedCurve] = useState<string | null>(null);
  const [pinnedMarkers, setPinnedMarkers] = useState<PinnedMarker[]>([]);
  const [chartDimensions, setChartDimensions] = useState<{
    left: number;
    width: number;
  } | null>(null);
  
  // Drag state for zoom
  const [dragState, setDragState] = useState<{
    isDragging: boolean;
    startX: number;
    startFreq: number;
    currentFreq: number;
  } | null>(null);
  
  // Hover state for crosshair
  const [hoverData, setHoverData] = useState<{
    freq: number;
    x: number;
    y: number;
  } | null>(null);

  // Update visible curves when configs change
  useEffect(() => {
    setVisibleCurves(new Set(curveConfigs.map((c) => c.id)));
    setSoloedCurve(null);
  }, [curveConfigs.length]);

  // Derived values
  const hasCustomZoom = currentZoom.min !== 20 || currentZoom.max !== 20000;

  // Filter data to zoom range
  const filteredData = useMemo(() => {
    return data.filter(
      (point) => point.freq >= currentZoom.min && point.freq <= currentZoom.max
    );
  }, [data, currentZoom]);

  // Generate ticks
  const xTicks = useMemo(() => {
    return getTicksForRange(currentZoom.min, currentZoom.max, isProMode);
  }, [currentZoom, isProMode]);

  const yTicks = useMemo(() => {
    const [min, max] = yDomain;
    const ticks: number[] = [];
    for (let i = min; i <= max; i += 5) {
      ticks.push(i);
    }
    return ticks;
  }, [yDomain]);

  // Handlers
  const handleZoomChange = useCallback((zoom: ZoomRange) => {
    setCurrentZoom(zoom);
    onZoomChange?.(zoom);
  }, [onZoomChange]);

  const handleResetZoom = useCallback(() => {
    handleZoomChange(ZOOM_PRESETS.full);
  }, [handleZoomChange]);

  const handleToggleCurve = useCallback((id: string) => {
    if (soloedCurve) {
      setSoloedCurve(null);
      return;
    }
    setVisibleCurves((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, [soloedCurve]);

  const handleSoloCurve = useCallback((id: string) => {
    setSoloedCurve((prev) => (prev === id ? null : id));
  }, []);

  const handleRemoveMarker = useCallback((id: string) => {
    setPinnedMarkers((prev) => prev.filter((m) => m.id !== id));
  }, []);

  // Find closest data point to a frequency
  const findClosestPoint = useCallback(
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

  // Convert pixel to frequency (log scale)
  const pixelToFreq = useCallback(
    (px: number): number => {
      if (!chartDimensions) return currentZoom.min;
      const { left, width } = chartDimensions;
      const percent = (px - left) / width;
      const logMin = Math.log10(currentZoom.min);
      const logMax = Math.log10(currentZoom.max);
      return Math.pow(10, logMin + percent * (logMax - logMin));
    },
    [chartDimensions, currentZoom]
  );

  // Handle chart click for pinning markers
  const handleChartClick = useCallback(
    (e: MouseEvent) => {
      if (!inspectMode || !chartDimensions || !containerRef.current) return;
      
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const freq = pixelToFreq(x);
      const point = findClosestPoint(freq);
      
      if (point) {
        const values: Record<string, number> = {};
        curveConfigs.forEach((config) => {
          if (point[config.id] !== undefined) {
            values[config.id] = point[config.id];
          }
        });
        
        setPinnedMarkers((prev) => [
          ...prev,
          {
            id: `marker-${Date.now()}`,
            freq: point.freq,
            values,
            x,
            y,
          },
        ]);
      }
    },
    [inspectMode, chartDimensions, pixelToFreq, findClosestPoint, curveConfigs]
  );

  // Mouse move for drag-to-zoom
  const handleMouseDown = useCallback(
    (e: MouseEvent) => {
      if (inspectMode || !chartDimensions) return;
      
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      
      const x = e.clientX - rect.left;
      const freq = pixelToFreq(x);
      
      setDragState({
        isDragging: true,
        startX: x,
        startFreq: freq,
        currentFreq: freq,
      });
    },
    [inspectMode, chartDimensions, pixelToFreq]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!containerRef.current) return;
      
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const freq = pixelToFreq(x);
      
      if (dragState?.isDragging) {
        setDragState((prev) => prev ? { ...prev, currentFreq: freq } : null);
      }
      
      setHoverData({ freq, x, y: e.clientY - rect.top });
    },
    [dragState, pixelToFreq]
  );

  const handleMouseUp = useCallback(() => {
    if (dragState?.isDragging) {
      const minFreq = Math.min(dragState.startFreq, dragState.currentFreq);
      const maxFreq = Math.max(dragState.startFreq, dragState.currentFreq);
      
      // Only zoom if the selection is significant
      if (maxFreq / minFreq > 1.2) {
        handleZoomChange({ min: minFreq, max: maxFreq });
      }
    }
    setDragState(null);
  }, [dragState, handleZoomChange]);

  const handleMouseLeave = useCallback(() => {
    setHoverData(null);
    if (dragState?.isDragging) {
      setDragState(null);
    }
  }, [dragState]);

  // Empty state
  if (data.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-primary"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </div>
          <p className="text-muted-foreground text-sm">Frequency response graph</p>
          <p className="text-muted-foreground text-xs mt-1">
            Select a model to view its curve
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col" ref={containerRef}>
      {/* Controls */}
      <div className="flex items-center justify-between mb-2 px-1 gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          {/* Inspect Mode Toggle */}
          <TooltipProvider delayDuration={300}>
            <UITooltip>
              <TooltipTrigger asChild>
                <Toggle
                  size="sm"
                  pressed={inspectMode}
                  onPressedChange={setInspectMode}
                  className="h-8 w-8 p-0"
                >
                  <Crosshair className="h-4 w-4" />
                </Toggle>
              </TooltipTrigger>
              <TooltipContent>Inspect Mode (click to pin measurements)</TooltipContent>
            </UITooltip>
          </TooltipProvider>

          {/* Region Labels Toggle (Pro only) */}
          {isProMode && (
            <TooltipProvider delayDuration={300}>
              <UITooltip>
                <TooltipTrigger asChild>
                  <Toggle
                    size="sm"
                    pressed={showRegionLabels}
                    onPressedChange={setShowRegionLabels}
                    className="h-8 w-8 p-0"
                  >
                    {showRegionLabels ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </Toggle>
                </TooltipTrigger>
                <TooltipContent>Toggle frequency region labels</TooltipContent>
              </UITooltip>
            </TooltipProvider>
          )}
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5">
          {/* Zoom Presets */}
          {isProMode ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1.5">
                  <ZoomIn className="h-3.5 w-3.5" />
                  <span className="text-xs">Zoom</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {Object.entries(ZOOM_PRESETS).map(([name, range]) => (
                  <DropdownMenuItem
                    key={name}
                    onClick={() => handleZoomChange(range)}
                    className={cn(
                      currentZoom.min === range.min && currentZoom.max === range.max
                        ? "bg-accent"
                        : ""
                    )}
                  >
                    <span className="capitalize">{name}</span>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {formatFrequency(range.min)}-{formatFrequency(range.max)}
                    </span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button
                variant={currentZoom.min === ZOOM_PRESETS.bass.min ? "default" : "outline"}
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => handleZoomChange(ZOOM_PRESETS.bass)}
              >
                Bass
              </Button>
              <Button
                variant={currentZoom.min === ZOOM_PRESETS.mids.min ? "default" : "outline"}
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => handleZoomChange(ZOOM_PRESETS.mids)}
              >
                Mids
              </Button>
              <Button
                variant={currentZoom.min === ZOOM_PRESETS.treble.min ? "default" : "outline"}
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => handleZoomChange(ZOOM_PRESETS.treble)}
              >
                Treble
              </Button>
            </>
          )}

          {/* Reset Zoom */}
          {hasCustomZoom && (
            <TooltipProvider delayDuration={300}>
              <UITooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={handleResetZoom}
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Reset zoom</TooltipContent>
              </UITooltip>
            </TooltipProvider>
          )}
        </div>

        {/* Zoom indicator */}
        {hasCustomZoom && (
          <div className="text-xs text-primary font-medium">
            {formatFrequency(currentZoom.min)} – {formatFrequency(currentZoom.max)}
          </div>
        )}
      </div>

      {/* Chart Container */}
      <div
        className={cn(
          "flex-1 min-h-[280px] relative",
          inspectMode
            ? "cursor-crosshair"
            : hasCustomZoom
            ? "cursor-default"
            : "cursor-ew-resize"
        )}
        onClick={handleChartClick}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={filteredData}
            margin={{ top: 20, right: 30, left: 10, bottom: showRegionLabels ? 30 : 10 }}
            onMouseMove={(state: any) => {
              if (state?.offset) {
                setChartDimensions({
                  left: state.offset.left ?? 55,
                  width: state.offset.width ?? 600,
                });
              }
            }}
          >
            {/* Grid */}
            <CartesianGrid
              strokeDasharray="2 4"
              stroke="hsl(var(--border))"
              opacity={0.4}
              horizontal
              vertical
            />

            {/* Zero reference line */}
            <ReferenceLine
              y={0}
              stroke="hsl(var(--muted-foreground))"
              strokeWidth={1.5}
              opacity={0.5}
            />

            {/* Drag selection area */}
            {dragState?.isDragging && (
              <ReferenceArea
                x1={Math.min(dragState.startFreq, dragState.currentFreq)}
                x2={Math.max(dragState.startFreq, dragState.currentFreq)}
                fill="hsl(var(--primary))"
                fillOpacity={0.15}
                stroke="hsl(var(--primary))"
                strokeOpacity={0.5}
              />
            )}

            {/* X Axis */}
            <XAxis
              dataKey="freq"
              scale="log"
              domain={[currentZoom.min, currentZoom.max]}
              type="number"
              ticks={xTicks}
              tickFormatter={formatFrequency}
              stroke="hsl(var(--muted-foreground))"
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
              axisLine={{ stroke: "hsl(var(--border))", strokeWidth: 1 }}
              tickLine={{ stroke: "hsl(var(--border))", strokeWidth: 1 }}
              allowDataOverflow
            />

            {/* Y Axis */}
            <YAxis
              domain={yDomain}
              ticks={yTicks}
              tickFormatter={(value) => `${value > 0 ? "+" : ""}${value}`}
              stroke="hsl(var(--muted-foreground))"
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
              axisLine={{ stroke: "hsl(var(--border))", strokeWidth: 1 }}
              tickLine={{ stroke: "hsl(var(--border))", strokeWidth: 1 }}
              width={45}
              label={{
                value: "dB",
                angle: -90,
                position: "insideLeft",
                fill: "hsl(var(--muted-foreground))",
                fontSize: 10,
                offset: 5,
              }}
            />

            {/* Tooltip */}
            <Tooltip
              content={({ active, payload }) => (
                <GraphTooltip
                  active={active}
                  payload={payload as any}
                  curveConfigs={curveConfigs}
                  inspectMode={inspectMode}
                />
              )}
              cursor={{
                stroke: inspectMode
                  ? "hsl(var(--primary))"
                  : "hsl(var(--muted-foreground))",
                strokeWidth: inspectMode ? 2 : 1,
                strokeDasharray: inspectMode ? undefined : "4 4",
              }}
            />

            {/* Render lines */}
            {curveConfigs.map((config) => {
              const isVisible = soloedCurve
                ? soloedCurve === config.id
                : visibleCurves.has(config.id);

              const isGhost = config.isGhost;
              const strokeWidth = isGhost ? 1 : config.isTarget ? 1.5 : 2;
              const opacity = isGhost ? 0.3 : 1;

              return (
                <Line
                  key={config.id}
                  type="monotone"
                  dataKey={config.id}
                  stroke={config.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={
                    config.isDashed ? "6 4" : isGhost ? "2 2" : undefined
                  }
                  strokeOpacity={opacity}
                  dot={false}
                  activeDot={
                    isGhost
                      ? false
                      : {
                          r: 4,
                          stroke: config.color,
                          strokeWidth: 2,
                          fill: "hsl(var(--background))",
                        }
                  }
                  hide={!isVisible}
                  isAnimationActive={false}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>

        {/* Pinned markers overlay */}
        <div className="absolute inset-0 pointer-events-none">
          {pinnedMarkers.map((marker) => (
            <InspectMarker
              key={marker.id}
              marker={marker}
              curveConfigs={curveConfigs}
              onRemove={handleRemoveMarker}
            />
          ))}
        </div>
      </div>

      {/* Region Labels */}
      {showRegionLabels && chartDimensions && (
        <RegionLabels
          zoomMin={currentZoom.min}
          zoomMax={currentZoom.max}
          chartWidth={chartDimensions.width}
          chartLeft={chartDimensions.left}
        />
      )}

      {/* Legend */}
      <EnhancedLegend
        curveConfigs={curveConfigs}
        visibleCurves={visibleCurves}
        soloedCurve={soloedCurve}
        onToggleCurve={handleToggleCurve}
        onSoloCurve={handleSoloCurve}
        isProMode={isProMode}
      />

      {/* X-axis label */}
      <div className="text-center text-xs text-muted-foreground mt-2">
        Frequency (Hz)
      </div>
    </div>
  );
}
