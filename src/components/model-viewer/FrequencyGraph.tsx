import { useMemo, useState, useRef, useEffect, useCallback } from "react";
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
import { CurveConfig, GraphDataPoint } from "@/hooks/useFrequencyGraph";
import { GraphControls, ZOOM_PRESETS } from "./graph/GraphControls";
import { RegionLabels } from "./graph/RegionLabels";
import { InspectMarkers } from "./graph/InspectMarkers";
import { EnhancedLegend } from "./graph/EnhancedLegend";
import { useGraphInteraction } from "./graph/useGraphInteraction";
import { GraphErrorBoundary, CurveDataWarning } from "./graph/GraphErrorBoundary";

interface FrequencyGraphProps {
  data: GraphDataPoint[];
  curveConfigs: CurveConfig[];
  yDomain: [number, number];
  isProMode?: boolean;
  pinnedCurves?: Set<string>;
  onPinCurve?: (id: string) => void;
  canShowDelta?: boolean;
  validationWarnings?: string[];
  onZoomChange?: (zoom: { min: number; max: number }) => void;
}

// Extended logarithmic x-axis ticks for pro audio
const FREQ_TICKS_FULL = [20, 30, 40, 50, 60, 80, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 8000, 10000, 15000, 20000];
const FREQ_TICKS_SIMPLE = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];

// Get appropriate ticks for zoom range
function getTicksForRange(min: number, max: number, isProMode: boolean): number[] {
  const baseTicks = isProMode ? FREQ_TICKS_FULL : FREQ_TICKS_SIMPLE;
  return baseTicks.filter((tick) => tick >= min && tick <= max);
}

// Format frequency for display
function formatFrequency(freq: number): string {
  if (freq >= 1000) {
    const k = freq / 1000;
    return k % 1 === 0 ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return freq.toString();
}

// Custom tooltip component
function CustomTooltip({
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
    <div className="bg-card/95 backdrop-blur-sm border border-border rounded-lg p-3 shadow-lg">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-sm font-mono font-semibold text-primary">
          {formatFrequency(freq)} Hz
        </span>
        {inspectMode && (
          <span className="text-[10px] text-muted-foreground bg-primary/10 px-1.5 py-0.5 rounded">
            Click to pin
          </span>
        )}
      </div>
      <div className="space-y-1">
        {payload.map((entry) => {
          const config = curveConfigs.find((c) => c.id === entry.dataKey);
          if (!config) return null;

          return (
            <div key={entry.dataKey} className="flex items-center gap-2 text-sm">
              <div
                className="w-3 h-0.5 rounded-full"
                style={{
                  backgroundColor: config.color,
                  borderStyle: config.isDashed ? "dashed" : "solid",
                }}
              />
              <span className="text-muted-foreground truncate max-w-[120px]">
                {config.name}:
              </span>
              <span className="font-mono font-medium ml-auto">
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

// Custom legend component
function CustomLegend({
  curveConfigs,
  visibleCurves,
  onToggleCurve,
}: {
  curveConfigs: CurveConfig[];
  visibleCurves: Set<string>;
  onToggleCurve: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 justify-center mt-3">
      {curveConfigs.map((config) => {
        const isVisible = visibleCurves.has(config.id);

        return (
          <button
            key={config.id}
            onClick={() => onToggleCurve(config.id)}
            className={`
              flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium
              transition-all duration-200 border
              ${
                isVisible
                  ? "bg-card border-border hover:border-primary/50"
                  : "bg-muted/30 border-transparent opacity-50 hover:opacity-75"
              }
            `}
          >
            <div
              className="w-4 h-0.5 rounded-full"
              style={{
                backgroundColor: config.color,
                opacity: isVisible ? 1 : 0.5,
              }}
            />
            <span className="truncate max-w-[100px]">{config.name}</span>
            {config.isTarget && (
              <span className="text-muted-foreground">(target)</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function FrequencyGraphInner({
  data,
  curveConfigs,
  yDomain,
  isProMode = false,
  pinnedCurves = new Set(),
  onPinCurve,
  canShowDelta = false,
  validationWarnings = [],
  onZoomChange,
}: FrequencyGraphProps) {
  const [dismissedWarning, setDismissedWarning] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [chartDimensions, setChartDimensions] = useState<{
    left: number;
    width: number;
    top: number;
    height: number;
  } | null>(null);

  // Track visible curves
  const [visibleCurves, setVisibleCurves] = useState<Set<string>>(
    () => new Set(curveConfigs.map((c) => c.id))
  );
  
  // Track soloed curve (only one at a time)
  const [soloedCurve, setSoloedCurve] = useState<string | null>(null);

  // Update visible curves when configs change
  useEffect(() => {
    setVisibleCurves(new Set(curveConfigs.map((c) => c.id)));
    setSoloedCurve(null); // Reset solo when configs change
  }, [curveConfigs]);

  const toggleCurve = useCallback((id: string) => {
    // If a curve is soloed, unsolo first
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
  
  const handlePinCurve = useCallback((id: string) => {
    onPinCurve?.(id);
  }, [onPinCurve]);

  // Graph interaction state and handlers
  const {
    inspectMode,
    setInspectMode,
    showRegionLabels,
    setShowRegionLabels,
    currentZoom,
    hasCustomZoom,
    pinnedMarkers,
    dragState,
    handleChartClick,
    handleMouseMove,
    handleDragStart,
    handleDragMove,
    handleDragEnd,
    handleMouseLeave,
    handleRemoveMarker,
    handleResetZoom,
    handleZoomChange,
  } = useGraphInteraction({ data, chartDimensions });

  // Filter data to zoom range
  const filteredData = useMemo(() => {
    return data.filter(
      (point) => point.freq >= currentZoom.min && point.freq <= currentZoom.max
    );
  }, [data, currentZoom]);

  // Get ticks for current zoom
  const xTicks = useMemo(() => {
    return getTicksForRange(currentZoom.min, currentZoom.max, isProMode);
  }, [currentZoom, isProMode]);

  // Generate Y-axis ticks
  const yTicks = useMemo(() => {
    const [min, max] = yDomain;
    const ticks: number[] = [];
    for (let i = min; i <= max; i += 5) {
      ticks.push(i);
    }
    return ticks;
  }, [yDomain]);

  // Major grid lines (at each tick)
  const majorGridLines = useMemo(() => {
    return xTicks;
  }, [xTicks]);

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
    <div className="h-full flex flex-col relative" ref={containerRef}>
      {/* Validation warnings */}
      {validationWarnings.length > 0 && !dismissedWarning && (
        <CurveDataWarning
          message={validationWarnings[0]}
          onDismiss={() => setDismissedWarning(true)}
        />
      )}
      
      {/* Controls */}
      <div className="flex items-center justify-between mb-2 px-1">
        <div className="text-xs text-muted-foreground">
          {hasCustomZoom && (
            <span className="text-primary">
              {formatFrequency(currentZoom.min)} - {formatFrequency(currentZoom.max)}
            </span>
          )}
        </div>
        <GraphControls
          isProMode={isProMode}
          inspectMode={inspectMode}
          onInspectModeChange={setInspectMode}
          showRegionLabels={showRegionLabels}
          onShowRegionLabelsChange={setShowRegionLabels}
          currentZoom={currentZoom}
          onZoomChange={handleZoomChange}
          onResetZoom={handleResetZoom}
          hasCustomZoom={hasCustomZoom}
        />
      </div>

      {/* Chart */}
      <div
        className={`flex-1 min-h-[280px] relative ${
          inspectMode ? "cursor-crosshair" : hasCustomZoom ? "cursor-default" : "cursor-ew-resize"
        }`}
        onClick={handleChartClick}
        onMouseMove={handleMouseMove}
        onMouseDown={!inspectMode ? handleDragStart : undefined}
        onMouseUp={handleDragEnd}
        onMouseLeave={handleMouseLeave}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={filteredData}
            margin={{ top: 20, right: 30, left: 10, bottom: 10 }}
            onMouseMove={(state: any) => {
              // Capture chart area dimensions
              if (state?.activeCoordinate && state?.chartX !== undefined) {
                const chartArea = {
                  left: state.offset?.left ?? 55,
                  width: state.offset?.width ?? 600,
                  top: state.offset?.top ?? 20,
                  height: state.offset?.height ?? 300,
                };
                setChartDimensions(chartArea);
              }
            }}
          >
            {/* Enhanced grid */}
            <CartesianGrid
              strokeDasharray="1 4"
              stroke="hsl(var(--border))"
              opacity={0.3}
              horizontal
              vertical
            />

            {/* Major vertical grid lines at key frequencies */}
            {majorGridLines.map((freq) => (
              <ReferenceLine
                key={`major-${freq}`}
                x={freq}
                stroke="hsl(var(--border))"
                strokeWidth={1}
                opacity={0.5}
              />
            ))}

            {/* Zero reference line */}
            <ReferenceLine
              y={0}
              stroke="hsl(var(--muted-foreground))"
              strokeWidth={1.5}
              opacity={0.6}
            />

            {/* Drag selection area */}
            {dragState?.isDragging && (
              <ReferenceArea
                x1={Math.min(dragState.startFreq, dragState.currentFreq)}
                x2={Math.max(dragState.startFreq, dragState.currentFreq)}
                fill="hsl(var(--primary))"
                fillOpacity={0.1}
                stroke="hsl(var(--primary))"
                strokeOpacity={0.5}
              />
            )}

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

            <Tooltip
              content={({ active, payload }) => (
                <CustomTooltip
                  active={active}
                  payload={payload as any}
                  curveConfigs={curveConfigs}
                  inspectMode={inspectMode}
                />
              )}
              cursor={{
                stroke: inspectMode ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                strokeWidth: inspectMode ? 2 : 1,
                strokeDasharray: inspectMode ? undefined : "4 4",
              }}
            />

            {/* Render lines for each curve */}
            {curveConfigs.map((config) => {
              // Determine visibility based on solo state
              const isVisible = soloedCurve 
                ? soloedCurve === config.id 
                : visibleCurves.has(config.id);
              
              // Ghost curves (L/R channels) render with reduced opacity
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
                  strokeDasharray={config.isDashed ? "6 4" : isGhost ? "2 2" : undefined}
                  strokeOpacity={opacity}
                  dot={false}
                  activeDot={isGhost ? false : {
                    r: 4,
                    stroke: config.color,
                    strokeWidth: 2,
                    fill: "hsl(var(--background))",
                  }}
                  hide={!isVisible}
                  isAnimationActive={false}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>

        {/* Pinned markers overlay */}
        <div className="absolute inset-0 pointer-events-none">
          <InspectMarkers
            markers={pinnedMarkers}
            curveConfigs={curveConfigs}
            onRemoveMarker={handleRemoveMarker}
          />
        </div>
      </div>

      {/* Region Labels */}
      {showRegionLabels && isProMode && chartDimensions && (
        <RegionLabels
          zoomMin={currentZoom.min}
          zoomMax={currentZoom.max}
          chartWidth={chartDimensions.width}
          chartLeft={chartDimensions.left}
        />
      )}

      {/* Legend - filter out ghost curves for cleaner display */}
      <EnhancedLegend
        curveConfigs={curveConfigs.filter(c => !c.isGhost)}
        visibleCurves={visibleCurves}
        pinnedCurves={pinnedCurves}
        soloedCurve={soloedCurve}
        onToggleCurve={toggleCurve}
        onSoloCurve={handleSoloCurve}
        onPinCurve={handlePinCurve}
        isProMode={isProMode}
      />

      {/* X-axis label */}
      <div className="text-center text-xs text-muted-foreground mt-2">
        Frequency (Hz)
      </div>
    </div>
  );
}

// Exported component with error boundary wrapper
export function FrequencyGraph(props: FrequencyGraphProps) {
  return (
    <GraphErrorBoundary>
      <FrequencyGraphInner {...props} />
    </GraphErrorBoundary>
  );
}
