import { FrequencyGraph } from "./FrequencyGraph";
import { useFrequencyGraph, ChannelMode, SmoothingPreset } from "@/hooks/useFrequencyGraph";
import { HeadphoneModel, TargetCurve } from "@/types/audio";
import { NormalizeOption } from "./graph/ProGraphSettings";

interface GraphAreaProps {
  currentModel: HeadphoneModel | null;
  comparisonModels: HeadphoneModel[];
  target: TargetCurve | null;
  channelMode: ChannelMode;
  smoothing: number;
  showTarget: boolean;
  isProMode?: boolean;
  normalize?: NormalizeOption;
  deltaMode?: boolean;
  showChannelMismatch?: boolean;
  pinnedCurves?: Set<string>;
  onPinCurve?: (id: string) => void;
}

export function GraphArea({
  currentModel,
  comparisonModels,
  target,
  channelMode,
  smoothing,
  showTarget,
  isProMode = false,
  normalize = "off",
  deltaMode = false,
  showChannelMismatch = false,
  pinnedCurves = new Set(),
  onPinCurve
}: GraphAreaProps) {
  const { graphData, curveConfigs, yDomain, canShowDelta } = useFrequencyGraph({
    currentModel,
    comparisonModels,
    target,
    channelMode,
    smoothing,
    showTarget,
    normalize,
    deltaMode,
    showChannelMismatch
  });

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 min-h-[300px] md:min-h-[400px] bg-card/50 rounded-xl border border-border p-4">
        <FrequencyGraph
          data={graphData}
          curveConfigs={curveConfigs}
          yDomain={yDomain}
          isProMode={isProMode}
          pinnedCurves={pinnedCurves}
          onPinCurve={onPinCurve}
          canShowDelta={canShowDelta}
        />
      </div>
    </div>
  );
}
