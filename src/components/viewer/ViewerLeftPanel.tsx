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
    <div className="p-4 space-y-6">
      {/* Current Model */}
      <section>
        <Label className="text-xs text-muted-foreground uppercase tracking-wide mb-2 block">
          Current Model
        </Label>
        {currentModel ? (
          <div className="p-3 rounded-lg bg-secondary/50 border border-border">
            <div className="flex items-center gap-2">
              <Headphones className="h-4 w-4 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="font-medium text-sm truncate">{currentModel.fullName}</p>
                <p className="text-xs text-muted-foreground truncate">{currentModel.fileRef}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-lg border border-dashed border-border text-center">
            <p className="text-sm text-muted-foreground mb-2">No model selected</p>
            <ModelSearch
              placeholder="Search to select..."
              className="w-full"
            />
          </div>
        )}
      </section>

      <Separator />

      {/* Comparisons */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <Label className="text-xs text-muted-foreground uppercase tracking-wide">
            Comparisons
          </Label>
          <Badge variant="outline" className="text-[10px]">
            {comparisonModels.length}/{maxComparisons}
          </Badge>
        </div>
        
        {/* Comparison list */}
        <div className="space-y-2 mb-3">
          {comparisonModels.map((model) => (
            <div
              key={`${model.id}-${model.fileRef}`}
              className="flex items-center gap-2 p-2 rounded-md bg-secondary/30 group"
            >
              <Layers className="h-3 w-3 text-muted-foreground shrink-0" />
              <span className="text-xs truncate flex-1">{model.fullName}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => onRemoveComparison(model.id)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>

        {/* Add comparison */}
        {canAddMore ? (
          <ModelSearch
            placeholder="Add comparison..."
            className="w-full"
            onSelect={onAddComparison}
          />
        ) : (
          <p className="text-xs text-muted-foreground text-center py-2">
            Max comparisons reached ({maxComparisons})
          </p>
        )}
      </section>

      {/* Delta Mode - Pro only with exactly 1 comparison */}
      {isProMode && canShowDelta && (
        <>
          <Separator />
          <section>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="h-4 w-4 text-primary" />
                <Label htmlFor="delta-mode" className="text-sm font-medium cursor-pointer">
                  Delta (A−B)
                </Label>
              </div>
              <Switch
                id="delta-mode"
                checked={state.deltaMode}
                onCheckedChange={onDeltaModeChange}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              Show difference between curves
            </p>
          </section>
        </>
      )}

      <Separator />

      {/* Channel */}
      <section>
        <Label className="text-xs text-muted-foreground uppercase tracking-wide mb-2 block">
          Channel
        </Label>
        <ToggleGroup
          type="single"
          value={state.channel}
          onValueChange={(v) => v && onChannelChange(v as ChannelMode)}
          className="w-full justify-stretch"
        >
          {channelOptions.map((opt) => (
            <ToggleGroupItem
              key={opt.value}
              value={opt.value}
              className="flex-1 text-xs"
            >
              {opt.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </section>

      <Separator />

      {/* Target Curve */}
      <section>
        <Label className="text-xs text-muted-foreground uppercase tracking-wide mb-2 block">
          Reference Curve
        </Label>
        <Select value={state.targetId} onValueChange={onTargetChange}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover border-border">
            {targetOptions.map((opt) => (
              <SelectItem key={opt.id} value={opt.id}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </section>

      <Separator />

      {/* Smoothing */}
      <section>
        <Label className="text-xs text-muted-foreground uppercase tracking-wide mb-2 block">
          Smoothing
        </Label>
        {isProMode ? (
          <div className="space-y-2">
            <Slider
              value={[state.smoothing]}
              min={0}
              max={10}
              step={1}
              onValueChange={([v]) => onSmoothingChange(v)}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Raw</span>
              <span>{state.smoothing}</span>
              <span>Smooth</span>
            </div>
          </div>
        ) : (
          <ToggleGroup
            type="single"
            value={state.smoothingPreset}
            onValueChange={(v) => v && onSmoothingPresetChange(v as SmoothingPreset)}
            className="w-full justify-stretch"
          >
            {smoothingPresets.map((opt) => (
              <ToggleGroupItem
                key={opt.value}
                value={opt.value}
                className="flex-1 text-xs"
              >
                {opt.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
      </section>

      <Separator />

      {/* Normalize */}
      <section>
        <Label className="text-xs text-muted-foreground uppercase tracking-wide mb-2 block">
          Normalize
        </Label>
        <ToggleGroup
          type="single"
          value={state.normalize}
          onValueChange={(v) => v && onNormalizeChange(v as NormalizeOption)}
          className="w-full justify-stretch"
        >
          {normalizeOptions.map((opt) => (
            <ToggleGroupItem
              key={opt.value}
              value={opt.value}
              className="flex-1 text-xs"
            >
              {opt.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </section>
    </div>
  );
}
