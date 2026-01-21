import { ChevronDown, Headphones, X, Plus, Ear, Eye, EyeOff, HelpCircle, GitCompare, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useState, useMemo } from "react";
import { HeadphoneModel, TargetsData } from "@/types/audio";
import { ChannelMode, SmoothingPreset } from "@/hooks/useFrequencyGraph";
import modelsData from "@/data/models.json";
import targetsData from "@/data/targets.json";

const allModels = modelsData as HeadphoneModel[];
const targets = targetsData as TargetsData;

// Overlay limits
export const SIMPLE_MODE_MAX_OVERLAYS = 3;
export const PRO_MODE_MAX_OVERLAYS = 6;

interface LeftSidebarProps {
  isProMode: boolean;
  currentModel: HeadphoneModel | null;
  comparisonModels: HeadphoneModel[];
  maxComparisons?: number;
  onAddComparison: (model: HeadphoneModel) => void;
  onRemoveComparison: (modelId: string) => void;
  selectedTarget: string;
  onTargetChange: (targetId: string) => void;
  showTarget: boolean;
  onShowTargetChange: (show: boolean) => void;
  channelMode: ChannelMode;
  onChannelModeChange: (mode: ChannelMode) => void;
  smoothing: number;
  onSmoothingChange: (value: number) => void;
  smoothingPreset: SmoothingPreset;
  onSmoothingPresetChange: (preset: SmoothingPreset) => void;
}

// Tooltip helper component
function HelpTooltip({ content }: { content: string }) {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <HelpCircle className="w-3 h-3 text-muted-foreground/60 hover:text-muted-foreground cursor-help transition-colors" />
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-[200px] text-xs">
          <p>{content}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function LeftSidebar({ 
  isProMode, 
  currentModel, 
  comparisonModels,
  maxComparisons = 3,
  onAddComparison,
  onRemoveComparison,
  selectedTarget,
  onTargetChange,
  showTarget,
  onShowTargetChange,
  channelMode,
  onChannelModeChange,
  smoothing,
  onSmoothingChange,
  smoothingPreset,
  onSmoothingPresetChange
}: LeftSidebarProps) {
  const [modelsOpen, setModelsOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const selectedModelIds = [
    currentModel?.id,
    ...comparisonModels.map(m => m.id)
  ].filter(Boolean);

  const availableModels = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return allModels.filter(m => {
      if (selectedModelIds.includes(m.id)) return false;
      if (!searchQuery) return true;
      return (
        m.name.toLowerCase().includes(query) ||
        m.brand.toLowerCase().includes(query)
      );
    });
  }, [searchQuery, selectedModelIds]);

  const handleAddModel = (model: HeadphoneModel) => {
    onAddComparison(model);
    setAddDialogOpen(false);
    setSearchQuery("");
  };

  // Friendly target options with descriptions
  const simpleTargetOptions = [
    { id: "harman", name: "Balanced", description: "Harman target - Popular, natural sound" },
    { id: "neutral", name: "Flat", description: "Neutral target - True reference" },
    { id: "off", name: "Off", description: "No target overlay" }
  ];

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4">
      {/* Selected Models */}
      <Collapsible open={modelsOpen} onOpenChange={setModelsOpen}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="w-full justify-between px-2 h-9 hover:bg-secondary/50 transition-colors">
            <span className="font-medium text-sm">Your Headphones</span>
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${modelsOpen ? "rotate-180" : ""}`} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-2 space-y-2 animate-in slide-in-from-top-2 duration-200">
          {/* Current Model */}
          {currentModel && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-primary/10 border border-primary/20 transition-all hover:bg-primary/15">
              {currentModel.type === "IEM" ? (
                <Ear className="w-4 h-4 text-primary shrink-0" />
              ) : (
                <Headphones className="w-4 h-4 text-primary shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium truncate block">{currentModel.brand} {currentModel.name}</span>
                <span className="text-xs text-muted-foreground">Main model</span>
              </div>
            </div>
          )}

          {/* Comparison Models */}
          {comparisonModels.map((model) => (
            <div
              key={model.id}
              className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50 group transition-all hover:bg-secondary/70"
            >
              {model.type === "IEM" ? (
                <Ear className="w-4 h-4 text-muted-foreground shrink-0" />
              ) : (
                <Headphones className="w-4 h-4 text-muted-foreground shrink-0" />
              )}
              <span className="text-sm flex-1 truncate">{model.brand} {model.name}</span>
              <Button 
                variant="ghost" 
                size="icon" 
                className="w-6 h-6 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => onRemoveComparison(model.id)}
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          ))}

          {/* Empty state for comparisons */}
          {comparisonModels.length === 0 && currentModel && (
            <div className="rounded-lg border border-dashed border-border p-3 text-center">
              <GitCompare className="w-5 h-5 text-muted-foreground/50 mx-auto mb-1.5" />
              <p className="text-xs text-muted-foreground">Compare with another model</p>
            </div>
          )}

          {/* Overlay limit warning */}
          {comparisonModels.length >= maxComparisons && (
            <div className="flex items-center gap-1.5 p-2 rounded-lg bg-warning/10 border border-warning/20 text-xs text-warning-foreground">
              <AlertTriangle className="w-3 h-3 text-warning shrink-0" />
              <span>
                Maximum {maxComparisons} comparisons in {isProMode ? "Pro" : "Simple"} mode
                {!isProMode && " (switch to Pro for 6)"}
              </span>
            </div>
          )}

          {/* Add Comparison Button */}
          {comparisonModels.length < maxComparisons && (
            <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="w-full mt-2 transition-all hover:border-primary/50 hover:bg-primary/5">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Comparison
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md animate-in zoom-in-95 duration-200">
                <DialogHeader>
                  <DialogTitle>Compare with another model</DialogTitle>
                </DialogHeader>
                <Command className="rounded-lg border border-border">
                  <CommandInput 
                    placeholder="Search headphones..." 
                    value={searchQuery}
                    onValueChange={setSearchQuery}
                  />
                  <CommandList className="max-h-64">
                    <CommandEmpty>No models found.</CommandEmpty>
                    <CommandGroup>
                      {availableModels.slice(0, 10).map((model) => (
                        <CommandItem
                          key={model.id}
                          value={`${model.brand} ${model.name}`}
                          onSelect={() => handleAddModel(model)}
                          className="cursor-pointer transition-colors"
                        >
                          <div className="flex items-center gap-3 w-full">
                            {model.type === "IEM" ? (
                              <Ear className="w-4 h-4 text-primary shrink-0" />
                            ) : (
                              <Headphones className="w-4 h-4 text-primary shrink-0" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">
                                {model.brand} {model.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {model.type}
                              </p>
                            </div>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </DialogContent>
            </Dialog>
          )}
        </CollapsibleContent>
      </Collapsible>

      {/* Settings */}
      <Collapsible open={settingsOpen} onOpenChange={setSettingsOpen}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="w-full justify-between px-2 h-9 hover:bg-secondary/50 transition-colors">
            <span className="font-medium text-sm">Graph Options</span>
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${settingsOpen ? "rotate-180" : ""}`} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-2 space-y-4 animate-in slide-in-from-top-2 duration-200">
          {/* Target */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs text-muted-foreground">Reference Curve</Label>
                <HelpTooltip content="A target curve is an ideal frequency response. Your headphone's curve is compared against this to generate EQ corrections." />
              </div>
              {selectedTarget !== "off" && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-6 h-6 transition-colors"
                  onClick={() => onShowTargetChange(!showTarget)}
                >
                  {showTarget ? (
                    <Eye className="w-3 h-3" />
                  ) : (
                    <EyeOff className="w-3 h-3" />
                  )}
                </Button>
              )}
            </div>
            {isProMode ? (
              <Select value={selectedTarget} onValueChange={onTargetChange}>
                <SelectTrigger className="bg-card transition-colors">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="off">Off</SelectItem>
                  {Object.values(targets).map((target) => (
                    <SelectItem key={target.id} value={target.id}>
                      {target.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <TooltipProvider delayDuration={400}>
                <ToggleGroup 
                  type="single" 
                  value={selectedTarget}
                  onValueChange={(value) => value && onTargetChange(value)}
                  className="justify-start"
                >
                  {simpleTargetOptions.map((option) => (
                    <Tooltip key={option.id}>
                      <TooltipTrigger asChild>
                        <ToggleGroupItem
                          value={option.id}
                          className="text-xs px-2.5 transition-all"
                        >
                          {option.name}
                        </ToggleGroupItem>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-xs">
                        {option.description}
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </ToggleGroup>
              </TooltipProvider>
            )}
          </div>

          {/* Channel Mode */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Label className="text-xs text-muted-foreground">Channel</Label>
              <HelpTooltip content="View left ear, right ear, or the average of both channels." />
            </div>
            <ToggleGroup 
              type="single" 
              value={channelMode}
              onValueChange={(value) => value && onChannelModeChange(value as ChannelMode)}
              className="justify-start"
            >
              <ToggleGroupItem value="left" className="text-xs px-3 transition-all">
                Left
              </ToggleGroupItem>
              <ToggleGroupItem value="avg" className="text-xs px-3 transition-all">
                Both
              </ToggleGroupItem>
              <ToggleGroupItem value="right" className="text-xs px-3 transition-all">
                Right
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          {/* Smoothing */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs text-muted-foreground">
                  {isProMode ? "Curve Smoothing" : "Detail Level"}
                </Label>
                <HelpTooltip content="Smoothing reduces noise in the curve. Higher smoothing shows the overall shape, lower shows more detail." />
              </div>
              {isProMode && (
                <span className="text-xs text-muted-foreground font-mono">{smoothing}</span>
              )}
            </div>
            {isProMode ? (
              <Slider 
                value={[smoothing]} 
                onValueChange={([value]) => onSmoothingChange(value)}
                max={10} 
                min={0}
                step={1}
                className="transition-all"
              />
            ) : (
              <ToggleGroup 
                type="single" 
                value={smoothingPreset}
                onValueChange={(value) => value && onSmoothingPresetChange(value as SmoothingPreset)}
                className="justify-start"
              >
                <ToggleGroupItem value="low" className="text-xs px-2.5 transition-all">
                  Detailed
                </ToggleGroupItem>
                <ToggleGroupItem value="medium" className="text-xs px-2.5 transition-all">
                  Normal
                </ToggleGroupItem>
                <ToggleGroupItem value="high" className="text-xs px-2.5 transition-all">
                  Smooth
                </ToggleGroupItem>
              </ToggleGroup>
            )}
          </div>

          {/* Compensation - Pro only */}
          {isProMode && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Label className="text-xs text-muted-foreground">Compensation</Label>
                <HelpTooltip content="HRTF compensation adjusts for how your ear naturally perceives sound. Coming soon." />
              </div>
              <Select disabled>
                <SelectTrigger className="bg-card">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="hrtf">HRTF</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
