import { useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  ReferenceLine
} from "recharts";
import { CurveConfig, GraphDataPoint } from "@/hooks/useFrequencyGraph";

interface FrequencyGraphProps {
  data: GraphDataPoint[];
  curveConfigs: CurveConfig[];
  yDomain: [number, number];
}

// Logarithmic x-axis ticks for frequency
const FREQ_TICKS = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];

// Format frequency for display
function formatFrequency(freq: number): string {
  if (freq >= 1000) {
    return `${freq / 1000}k`;
  }
  return freq.toString();
}

// Custom tooltip component
function CustomTooltip({ 
  active, 
  payload, 
  curveConfigs 
}: { 
  active?: boolean; 
  payload?: Array<{ dataKey: string; value: number; payload: GraphDataPoint }>;
  curveConfigs: CurveConfig[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  
  const freq = payload[0]?.payload?.freq;
  
  return (
    <div className="bg-card/95 backdrop-blur-sm border border-border rounded-lg p-3 shadow-lg">
      <div className="text-xs text-muted-foreground mb-2">
        {formatFrequency(freq)} Hz
      </div>
      <div className="space-y-1">
        {payload.map((entry) => {
          const config = curveConfigs.find(c => c.id === entry.dataKey);
          if (!config) return null;
          
          return (
            <div key={entry.dataKey} className="flex items-center gap-2 text-sm">
              <div 
                className="w-3 h-0.5 rounded-full"
                style={{ 
                  backgroundColor: config.color,
                  borderStyle: config.isDashed ? "dashed" : "solid"
                }}
              />
              <span className="text-muted-foreground truncate max-w-[120px]">
                {config.name}:
              </span>
              <span className="font-mono font-medium ml-auto">
                {entry.value >= 0 ? "+" : ""}{entry.value.toFixed(1)} dB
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
  payload,
  curveConfigs,
  visibleCurves,
  onToggleCurve
}: {
  payload?: Array<{ dataKey: string; value: string; color: string }>;
  curveConfigs: CurveConfig[];
  visibleCurves: Set<string>;
  onToggleCurve: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-3 justify-center mt-4">
      {curveConfigs.map((config) => {
        const isVisible = visibleCurves.has(config.id);
        
        return (
          <button
            key={config.id}
            onClick={() => onToggleCurve(config.id)}
            className={`
              flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium
              transition-all duration-200 border
              ${isVisible 
                ? "bg-card border-border hover:border-primary/50" 
                : "bg-muted/30 border-transparent opacity-50 hover:opacity-75"
              }
            `}
          >
            <div 
              className="w-4 h-0.5 rounded-full"
              style={{ 
                backgroundColor: config.color,
                opacity: isVisible ? 1 : 0.5
              }}
            />
            <span className="truncate max-w-[100px]">
              {config.name}
            </span>
            {config.isTarget && (
              <span className="text-muted-foreground">(target)</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function FrequencyGraph({ data, curveConfigs, yDomain }: FrequencyGraphProps) {
  // Track visible curves - all visible by default
  const [visibleCurves, setVisibleCurves] = useState<Set<string>>(() => 
    new Set(curveConfigs.map(c => c.id))
  );

  // Update visible curves when configs change
  useMemo(() => {
    setVisibleCurves(new Set(curveConfigs.map(c => c.id)));
  }, [curveConfigs]);

  const toggleCurve = (id: string) => {
    setVisibleCurves(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Generate Y-axis ticks
  const yTicks = useMemo(() => {
    const [min, max] = yDomain;
    const ticks: number[] = [];
    for (let i = min; i <= max; i += 5) {
      ticks.push(i);
    }
    return ticks;
  }, [yDomain]);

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
          <p className="text-muted-foreground text-xs mt-1">Select a model to view its curve</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 min-h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 20, right: 30, left: 10, bottom: 10 }}
          >
            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="hsl(var(--border))" 
              opacity={0.4}
              horizontal
              vertical
            />
            
            {/* Zero reference line */}
            <ReferenceLine 
              y={0} 
              stroke="hsl(var(--muted-foreground))" 
              strokeWidth={1}
              opacity={0.5}
            />
            
            <XAxis
              dataKey="freq"
              scale="log"
              domain={[20, 20000]}
              type="number"
              ticks={FREQ_TICKS}
              tickFormatter={formatFrequency}
              stroke="hsl(var(--muted-foreground))"
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
              axisLine={{ stroke: "hsl(var(--border))" }}
              tickLine={{ stroke: "hsl(var(--border))" }}
            />
            
            <YAxis
              domain={yDomain}
              ticks={yTicks}
              tickFormatter={(value) => `${value > 0 ? "+" : ""}${value}`}
              stroke="hsl(var(--muted-foreground))"
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
              axisLine={{ stroke: "hsl(var(--border))" }}
              tickLine={{ stroke: "hsl(var(--border))" }}
              width={45}
              label={{ 
                value: "dB", 
                angle: -90, 
                position: "insideLeft",
                fill: "hsl(var(--muted-foreground))",
                fontSize: 11,
                offset: 5
              }}
            />
            
            <Tooltip
              content={({ active, payload }) => (
                <CustomTooltip 
                  active={active} 
                  payload={payload as any} 
                  curveConfigs={curveConfigs}
                />
              )}
              cursor={{ 
                stroke: "hsl(var(--primary))", 
                strokeWidth: 1,
                strokeDasharray: "4 4"
              }}
            />
            
            {/* Render lines for each curve */}
            {curveConfigs.map((config) => (
              <Line
                key={config.id}
                type="monotone"
                dataKey={config.id}
                stroke={config.color}
                strokeWidth={config.isTarget ? 1.5 : 2}
                strokeDasharray={config.isDashed ? "6 4" : undefined}
                dot={false}
                activeDot={{ 
                  r: 4, 
                  stroke: config.color,
                  strokeWidth: 2,
                  fill: "hsl(var(--background))"
                }}
                hide={!visibleCurves.has(config.id)}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      
      {/* Legend */}
      <CustomLegend
        curveConfigs={curveConfigs}
        visibleCurves={visibleCurves}
        onToggleCurve={toggleCurve}
      />
      
      {/* X-axis label */}
      <div className="text-center text-xs text-muted-foreground mt-2">
        Frequency (Hz)
      </div>
    </div>
  );
}
