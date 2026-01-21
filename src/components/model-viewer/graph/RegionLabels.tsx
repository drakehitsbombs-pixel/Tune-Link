import { useMemo } from "react";

// Audio frequency regions with their ranges
export const FREQUENCY_REGIONS = [
  { name: "Sub", start: 20, end: 60, color: "hsl(var(--primary) / 0.15)" },
  { name: "Bass", start: 60, end: 250, color: "hsl(var(--primary) / 0.1)" },
  { name: "Low Mid", start: 250, end: 500, color: "hsl(var(--muted) / 0.1)" },
  { name: "Mid", start: 500, end: 2000, color: "hsl(var(--muted) / 0.05)" },
  { name: "Upper Mid", start: 2000, end: 4000, color: "hsl(var(--muted) / 0.1)" },
  { name: "Presence", start: 4000, end: 6000, color: "hsl(var(--primary) / 0.1)" },
  { name: "Brilliance", start: 6000, end: 12000, color: "hsl(var(--primary) / 0.08)" },
  { name: "Air", start: 12000, end: 20000, color: "hsl(var(--primary) / 0.05)" },
];

interface RegionLabelsProps {
  zoomMin: number;
  zoomMax: number;
  chartWidth: number;
  chartLeft: number;
}

export function RegionLabels({ zoomMin, zoomMax, chartWidth, chartLeft }: RegionLabelsProps) {
  const visibleRegions = useMemo(() => {
    return FREQUENCY_REGIONS.filter(
      (region) => region.end > zoomMin && region.start < zoomMax
    ).map((region) => {
      // Clamp region to visible range
      const clampedStart = Math.max(region.start, zoomMin);
      const clampedEnd = Math.min(region.end, zoomMax);
      
      // Calculate position using log scale
      const logMin = Math.log10(zoomMin);
      const logMax = Math.log10(zoomMax);
      const logStart = Math.log10(clampedStart);
      const logEnd = Math.log10(clampedEnd);
      
      const startPercent = ((logStart - logMin) / (logMax - logMin)) * 100;
      const endPercent = ((logEnd - logMin) / (logMax - logMin)) * 100;
      
      return {
        ...region,
        startPercent,
        widthPercent: endPercent - startPercent,
      };
    });
  }, [zoomMin, zoomMax]);

  return (
    <div 
      className="relative h-5 mt-1"
      style={{ 
        marginLeft: chartLeft,
        width: chartWidth,
      }}
    >
      {visibleRegions.map((region) => (
        <div
          key={region.name}
          className="absolute h-full flex items-center justify-center border-x border-border/30 first:border-l-0 last:border-r-0"
          style={{
            left: `${region.startPercent}%`,
            width: `${region.widthPercent}%`,
            backgroundColor: region.color,
          }}
        >
          {region.widthPercent > 8 && (
            <span className="text-[9px] text-muted-foreground/70 font-medium truncate px-0.5">
              {region.name}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
