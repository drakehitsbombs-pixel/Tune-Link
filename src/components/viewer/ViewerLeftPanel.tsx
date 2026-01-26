import { Plus, X, Headphones, Layers, ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import { ModelSearch } from "@/components/search/ModelSearch";
import type { ViewerStateV2, ViewerModel } from "@/hooks/useViewerStateV2";
import type { ChannelMode, SmoothingPreset } from "@/hooks/useFrequencyGraph";
import type { NormalizeOption } from "@/components/model-viewer/graph/ProGraphSettings";
import type { SearchableModel } from "@/hooks/useModelSearch";
import { cn } from "@/lib/utils";

interface ViewerLeftPanelProps {
  currentModel: ViewerModel | null;
  comparisonModels: ViewerModel[];
  state: ViewerStateV2;
  maxComparisons: number;
  canShowDelta: boolean;
  onAddComparison: (model: SearchableModel, variantIdx?: number) => void;
  onRemoveComparison: (modelId: string) => void;
  onChannelChange: (channel: ChannelMode) => void;
  onSmoothingChange: (value: number) => void;
  onSmoothingPresetChange: (preset: SmoothingPreset) => void;
  onTargetChange: (targetId: string) => void;
  onTargetVisibleChange: (visible: boolean) => void;
  onNormalizeChange: (normalize: NormalizeOption) => void;
  onDeltaModeChange: (enabled: boolean) => void;
}

const targetOptions = [
  { id: "off", label: "Off" },
  { id: "harman", label: "Harman-ish" },
  { id: "neutral", label: "Neutral" },
  { id: "diffuse", label: "Diffuse Field" },
];

const channelOptions: { value: ChannelMode; label: string }[] = [
  { value: "left", label: "L" },
  { value: "avg", label: "Both" },
  { value: "right", label: "R" },
];

const smoothingPresets: { value: SmoothingPreset; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Med" },
  { value: "high", label: "High" },
];

const normalizeOptions: { value: NormalizeOption; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "1kHz", label: "1kHz" },
  { value: "500Hz", label: "500Hz" },
];

export function ViewerLeftPanel({
  currentModel,
  comparisonModels,
  state,
  maxComparisons,
  canShowDelta,
  onAddComparison,
  onRemoveComparison,
  onChannelChange,
  onSmoothingChange,
  onSmoothingPresetChange,
  onTargetChange,
  onTargetVisibleChange,
  onNormalizeChange,
  onDeltaModeChange,
}: ViewerLeftPanelProps) {
  const isProMode = state.mode === "pro";
  const canAddMore = comparisonModels.length < maxComparisons;

  return (
    <div className="p-6 space-y-8">
      {/* Current Model */}
      <section>
        <Label className="text-xs text-muted-foreground uppercase tracking-wider mb-3 block">
          Model
        </Label>
        {currentModel ? (
          <div className="p-4 rounded-xl bg-secondary/30">
            <div className="flex items-center gap-3">
              <Headphones className="h-5 w-5 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="font-medium truncate">{currentModel.fullName}</p>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{currentModel.fileRef}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-xl border border-dashed border-border/50 text-center">
            <p className="text-sm text-muted-foreground mb-3">No model selected</p>
            <ModelSearch placeholder="Search..." className="w-full" />
          </div>
        )}
      </section>

      {/* Comparisons */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <Label className="text-xs text-muted-foreground uppercase tracking-wider">
            Comparisons
          </Label>
          <span className="text-xs text-muted-foreground">{comparisonModels.length}/{maxComparisons}</span>
        </div>
        
        <div className="space-y-2 mb-3">
          {comparisonModels.map((model) => (
            <div
              key={`${model.id}-${model.fileRef}`}
              className="flex items-center gap-2 p-3 rounded-lg bg-secondary/20 group"
            >
              <Layers className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="text-sm truncate flex-1">{model.fullName}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 opacity-0 group-hover:opacity-100"
                onClick={() => onRemoveComparison(model.id)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>

        {canAddMore ? (
          <ModelSearch placeholder="Add comparison..." className="w-full" onSelect={onAddComparison} />
        ) : (
          <p className="text-xs text-muted-foreground text-center py-2">Max reached</p>
        )}
      </section>

      {/* Delta Mode - Pro only */}
      {isProMode && canShowDelta && (
        <section className="flex items-center justify-between p-4 rounded-xl bg-secondary/20">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">Delta (A−B)</span>
          </div>
          <Switch checked={state.deltaMode} onCheckedChange={onDeltaModeChange} />
        </section>
      )}

      {/* Channel */}
      <section>
        <Label className="text-xs text-muted-foreground uppercase tracking-wider mb-3 block">
          Channel
        </Label>
        <ToggleGroup
          type="single"
          value={state.channel}
          onValueChange={(v) => v && onChannelChange(v as ChannelMode)}
          className="w-full"
        >
          {channelOptions.map((opt) => (
            <ToggleGroupItem key={opt.value} value={opt.value} className="flex-1 text-sm">
              {opt.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </section>

      {/* Target Curve */}
      <section>
        <Label className="text-xs text-muted-foreground uppercase tracking-wider mb-3 block">
          Reference Curve
        </Label>
        <Select value={state.targetId} onValueChange={onTargetChange}>
          <SelectTrigger className="w-full bg-secondary/30 border-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover">
            {targetOptions.map((opt) => (
              <SelectItem key={opt.id} value={opt.id}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </section>

      {/* Smoothing */}
      <section>
        <Label className="text-xs text-muted-foreground uppercase tracking-wider mb-3 block">
          Smoothing
        </Label>
        {isProMode ? (
          <div className="space-y-3">
            <Slider
              value={[state.smoothing]}
              min={0}
              max={10}
              step={1}
              onValueChange={([v]) => onSmoothingChange(v)}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Raw</span>
              <span className="font-mono">{state.smoothing}</span>
              <span>Smooth</span>
            </div>
          </div>
        ) : (
          <ToggleGroup
            type="single"
            value={state.smoothingPreset}
            onValueChange={(v) => v && onSmoothingPresetChange(v as SmoothingPreset)}
            className="w-full"
          >
            {smoothingPresets.map((opt) => (
              <ToggleGroupItem key={opt.value} value={opt.value} className="flex-1 text-sm">
                {opt.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      </section>

      {/* Normalize */}
      <section>
        <Label className="text-xs text-muted-foreground uppercase tracking-wider mb-3 block">
          Normalize
        </Label>
        <ToggleGroup
          type="single"
          value={state.normalize}
          onValueChange={(v) => v && onNormalizeChange(v as NormalizeOption)}
          className="w-full"
        >
          {normalizeOptions.map((opt) => (
            <ToggleGroupItem key={opt.value} value={opt.value} className="flex-1 text-sm">
              {opt.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </section>
    </div>
  );
}
