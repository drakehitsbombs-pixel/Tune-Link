import { X } from "lucide-react";
import { CurveConfig } from "@/hooks/useFrequencyGraph";

export interface PinnedMarker {
  id: string;
  freq: number;
  values: Record<string, number>;
  x: number;
  y: number;
}

interface InspectMarkersProps {
  markers: PinnedMarker[];
  curveConfigs: CurveConfig[];
  onRemoveMarker: (id: string) => void;
}

export function InspectMarkerTooltip({
  marker,
  curveConfigs,
  onRemove,
}: {
  marker: PinnedMarker;
  curveConfigs: CurveConfig[];
  onRemove: () => void;
}) {
  const formatFreq = (freq: number) => {
    if (freq >= 1000) return `${(freq / 1000).toFixed(1)}k`;
    return freq.toFixed(0);
  };

  return (
    <div
      className="absolute z-20 pointer-events-auto"
      style={{
        left: marker.x,
        top: marker.y,
        transform: "translate(-50%, -100%)",
      }}
    >
      {/* Pin line */}
      <div className="absolute left-1/2 top-full w-px h-4 bg-primary/60 -translate-x-1/2" />
      
      {/* Pin dot */}
      <div className="absolute left-1/2 top-full w-2 h-2 rounded-full bg-primary border-2 border-background -translate-x-1/2 translate-y-3" />
      
      {/* Tooltip card */}
      <div className="bg-card/95 backdrop-blur-sm border border-primary/30 rounded-lg p-2 shadow-lg min-w-[120px] -translate-y-2">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-xs font-mono font-semibold text-primary">
            {formatFreq(marker.freq)} Hz
          </span>
          <button
            onClick={onRemove}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
        <div className="space-y-0.5">
          {Object.entries(marker.values).map(([key, value]) => {
            const config = curveConfigs.find((c) => c.id === key);
            if (!config) return null;
            
            return (
              <div key={key} className="flex items-center gap-1.5 text-xs">
                <div
                  className="w-2 h-0.5 rounded-full shrink-0"
                  style={{ backgroundColor: config.color }}
                />
                <span className="text-muted-foreground truncate max-w-[60px]">
                  {config.name.split(" ").pop()}
                </span>
                <span className="font-mono ml-auto">
                  {value >= 0 ? "+" : ""}{value.toFixed(1)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function InspectMarkers({
  markers,
  curveConfigs,
  onRemoveMarker,
}: InspectMarkersProps) {
  return (
    <>
      {markers.map((marker) => (
        <InspectMarkerTooltip
          key={marker.id}
          marker={marker}
          curveConfigs={curveConfigs}
          onRemove={() => onRemoveMarker(marker.id)}
        />
      ))}
    </>
  );
}
