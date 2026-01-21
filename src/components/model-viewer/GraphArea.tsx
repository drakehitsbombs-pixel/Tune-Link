import { FrequencyGraph } from "./FrequencyGraph";
import { useFrequencyGraph, ChannelMode, SmoothingPreset } from "@/hooks/useFrequencyGraph";
import { HeadphoneModel, TargetCurve } from "@/types/audio";

interface GraphAreaProps {
  currentModel: HeadphoneModel | null;
  comparisonModels: HeadphoneModel[];
  target: TargetCurve | null;
  channelMode: ChannelMode;
  smoothing: number;
  showTarget: boolean;
  isProMode?: boolean;
}

export function GraphArea({
  currentModel,
  comparisonModels,
  target,
  channelMode,
  smoothing,
  showTarget,
  isProMode = false
}: GraphAreaProps) {
  const { graphData, curveConfigs, yDomain } = useFrequencyGraph({
    currentModel,
    comparisonModels,
    target,
    channelMode,
    smoothing,
    showTarget
  });

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 min-h-[300px] md:min-h-[400px] bg-card/50 rounded-xl border border-border p-4">
        <FrequencyGraph
          data={graphData}
          curveConfigs={curveConfigs}
          yDomain={yDomain}
          isProMode={isProMode}
        />
      </div>
    </div>
  );
}
