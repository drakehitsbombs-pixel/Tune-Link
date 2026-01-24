import { useMemo } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import type { ViewerStateV2, ViewerModel } from "@/hooks/useViewerStateV2";
import type { TargetCurve, HeadphoneModel } from "@/types/audio";
import { GraphArea } from "@/components/model-viewer/GraphArea";

interface ViewerGraphPanelProps {
  currentModel: ViewerModel | null;
  comparisonModels: ViewerModel[];
  state: ViewerStateV2;
  targetCurve: TargetCurve | null;
}

export function ViewerGraphPanel({
  currentModel,
  comparisonModels,
  state,
  targetCurve,
}: ViewerGraphPanelProps) {
  // Note: In a full implementation, we'd fetch the actual curve data here
  // For now, we'll show a placeholder or use mock data
  
  if (!currentModel) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center p-8">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
          <h3 className="font-display text-lg font-semibold mb-2">No Model Selected</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Search for a headphone model to view its frequency response curve and generate EQ presets.
          </p>
        </div>
      </div>
    );
  }

  // Convert ViewerModel to HeadphoneModel format for GraphArea
  // In production, this would come from the curve fetcher
  const mockCurrentModel: HeadphoneModel = useMemo(() => ({
    id: currentModel.id,
    brand: currentModel.fullName.split(" ")[0] || "Unknown",
    name: currentModel.fullName,
    type: "IEM",
    tags: [],
    curves: {
      left: generateMockCurve(),
      right: generateMockCurve(0.2),
    },
    metadata: {
      sourceName: "Squiglink",
      rig: "IEC 711",
      date: new Date().toISOString(),
    },
  }), [currentModel]);

  const mockComparisonModels: HeadphoneModel[] = useMemo(() =>
    comparisonModels.map((m, i) => ({
      id: m.id,
      brand: m.fullName.split(" ")[0] || "Unknown",
      name: m.fullName,
      type: "IEM",
      tags: [],
      curves: {
        left: generateMockCurve(i * 0.5),
        right: generateMockCurve(i * 0.5 + 0.2),
      },
      metadata: {
        sourceName: "Squiglink",
        rig: "IEC 711",
        date: new Date().toISOString(),
      },
    })), [comparisonModels]);

  return (
    <div className="h-full">
      <GraphArea
        currentModel={mockCurrentModel}
        comparisonModels={mockComparisonModels}
        target={targetCurve}
        channelMode={state.channel}
        smoothing={state.smoothing}
        showTarget={state.targetVisible}
        isProMode={state.mode === "pro"}
        normalize={state.normalize}
        deltaMode={false}
        showChannelMismatch={false}
      />
    </div>
  );
}

// Generate mock frequency response data
function generateMockCurve(offset = 0): Array<{ freq: number; db: number }> {
  const frequencies = [20, 30, 50, 100, 200, 500, 1000, 2000, 3000, 4000, 5000, 6000, 8000, 10000, 12000, 16000, 20000];
  
  return frequencies.map((freq) => {
    // Create a realistic-looking FR curve
    let db = 0;
    
    // Sub bass roll-off
    if (freq < 50) db = -2 + (freq / 50) * 2;
    
    // Bass boost
    if (freq >= 50 && freq < 200) db = 2 + Math.sin(freq / 50) * 2;
    
    // Midrange
    if (freq >= 200 && freq < 2000) db = 0 + Math.sin(freq / 500) * 1;
    
    // Presence peak
    if (freq >= 2000 && freq < 4000) db = 3 + Math.sin(freq / 1000) * 2;
    
    // Treble
    if (freq >= 4000 && freq < 10000) db = 1 - (freq - 4000) / 6000 * 3;
    
    // Air roll-off
    if (freq >= 10000) db = -2 - (freq - 10000) / 10000 * 4;
    
    // Add some randomness and offset
    db += offset + (Math.random() - 0.5) * 0.5;
    
    return { freq, db: Math.round(db * 10) / 10 };
  });
}
