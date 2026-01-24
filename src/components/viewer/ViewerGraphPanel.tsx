import { useMemo } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import type { ViewerStateV2, ViewerModel } from "@/hooks/useViewerStateV2";
import type { TargetCurve } from "@/types/audio";
import { ViewerFrequencyGraph, type FrequencyPoint } from "./ViewerFrequencyGraph";
import { useViewerGraph } from "@/hooks/useViewerGraph";

interface ViewerGraphPanelProps {
  currentModel: ViewerModel | null;
  comparisonModels: ViewerModel[];
  state: ViewerStateV2;
  targetCurve: TargetCurve | null;
}

// Generate realistic mock frequency response data
function generateMockCurve(offset = 0, variance = 0.5): FrequencyPoint[] {
  // Generate ~200 points from 20Hz to 20kHz on log scale
  const points: FrequencyPoint[] = [];
  const numPoints = 200;
  const logMin = Math.log10(20);
  const logMax = Math.log10(20000);
  const logStep = (logMax - logMin) / (numPoints - 1);

  for (let i = 0; i < numPoints; i++) {
    const freq = Math.pow(10, logMin + i * logStep);
    let db = 0;

    // Sub bass roll-off
    if (freq < 50) {
      db = -4 + (freq / 50) * 4;
    }
    // Bass boost
    else if (freq < 200) {
      db = 2 + Math.sin((freq - 50) / 50) * 2;
    }
    // Lower midrange
    else if (freq < 500) {
      db = 0.5 - ((freq - 200) / 300) * 0.5;
    }
    // Upper midrange
    else if (freq < 2000) {
      db = 0 + Math.sin(freq / 400) * 0.8;
    }
    // Presence peak
    else if (freq < 4000) {
      db = 2 + Math.sin((freq - 2000) / 500) * 2;
    }
    // Lower treble
    else if (freq < 8000) {
      db = 1 - ((freq - 4000) / 4000) * 2;
    }
    // Upper treble dip and recovery
    else if (freq < 12000) {
      db = -1 + Math.sin((freq - 8000) / 1000) * 1.5;
    }
    // Air roll-off
    else {
      db = -2 - ((freq - 12000) / 8000) * 4;
    }

    // Add some randomness and the offset
    db += offset + (Math.random() - 0.5) * variance;
    
    points.push({ freq: Math.round(freq), db: Math.round(db * 10) / 10 });
  }

  return points;
}

export function ViewerGraphPanel({
  currentModel,
  comparisonModels,
  state,
  targetCurve,
}: ViewerGraphPanelProps) {
  // Generate mock curve data for current model
  // In production, this would come from useCurveFetcher
  const mockCurrentModelCurves = useMemo(() => {
    if (!currentModel) return null;
    
    return {
      id: currentModel.id,
      name: currentModel.fullName,
      curves: {
        left: generateMockCurve(0, 0.3),
        right: generateMockCurve(0.3, 0.3), // Slight L/R difference
      },
    };
  }, [currentModel]);

  // Generate mock curves for comparison models
  const mockComparisonCurves = useMemo(() => {
    return comparisonModels.map((model, index) => ({
      id: model.id,
      name: model.fullName,
      curves: {
        left: generateMockCurve((index + 1) * 1.5, 0.4),
        right: generateMockCurve((index + 1) * 1.5 + 0.2, 0.4),
      },
    }));
  }, [comparisonModels]);

  // Use the viewer graph hook to process data
  const { graphData, curveConfigs, yDomain, showGhostChannels } = useViewerGraph({
    currentModel,
    comparisonModels,
    state,
    targetCurve,
    currentModelCurves: mockCurrentModelCurves,
    comparisonCurvesData: mockComparisonCurves,
  });

  // Empty state
  if (!currentModel) {
    return (
      <div className="h-full flex items-center justify-center bg-card/30 rounded-xl border border-border">
        <div className="text-center p-8">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="h-8 w-8 text-primary/50" />
          </div>
          <h3 className="font-display text-lg font-semibold mb-2 text-foreground">No Model Selected</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Search for a headphone model to view its frequency response curve and generate EQ presets.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-card/50 rounded-xl border border-border p-4 flex flex-col">
      {/* Model name header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <h2 className="font-display font-semibold text-foreground truncate max-w-[300px]">
            {currentModel.fullName}
          </h2>
          {state.channel !== "avg" && (
            <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded">
              {state.channel === "left" ? "Left" : "Right"} Channel
            </span>
          )}
        </div>
        {comparisonModels.length > 0 && (
          <span className="text-xs text-muted-foreground">
            + {comparisonModels.length} comparison{comparisonModels.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Graph */}
      <div className="flex-1 min-h-[400px]">
        <ViewerFrequencyGraph
          data={graphData}
          curveConfigs={curveConfigs}
          yDomain={yDomain}
          isProMode={state.mode === "pro"}
          showGhostChannels={showGhostChannels}
        />
      </div>
    </div>
  );
}
