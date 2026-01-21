import { ChevronDown, Headphones, X, Plus, Ear, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useState, useMemo } from "react";
import { HeadphoneModel, TargetsData } from "@/types/audio";
import { ChannelMode, SmoothingPreset } from "@/hooks/useFrequencyGraph";
import modelsData from "@/data/models.json";
import targetsData from "@/data/targets.json";

const allModels = modelsData as HeadphoneModel[];
const targets = targetsData as TargetsData;

interface LeftSidebarProps {
  isProMode: boolean;
  currentModel: HeadphoneModel | null;
  comparisonModels: HeadphoneModel[];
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

export function LeftSidebar({ 
  isProMode, 
  currentModel, 
  comparisonModels,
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

  // Simple mode target options
  const simpleTargetOptions = [
    { id: "harman", name: "Harman-ish" },
    { id: "neutral", name: "Neutral" },
    { id: "off", name: "Off" }
  ];

  return (
    <div className="h-full overflow-y-auto p-4 space-y-4">
      {/* Selected Models */}
      <Collapsible open={modelsOpen} onOpenChange={setModelsOpen}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="w-full justify-between px-2 h-9">
            <span className="font-medium text-sm">Selected Models</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${modelsOpen ? "rotate-180" : ""}`} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-2 space-y-2">
          {/* Current Model */}
          {currentModel && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-primary/10 border border-primary/20">
              {currentModel.type === "IEM" ? (
                <Ear className="w-4 h-4 text-primary shrink-0" />
              ) : (
                <Headphones className="w-4 h-4 text-primary shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium truncate block">{currentModel.brand} {currentModel.name}</span>
                <span className="text-xs text-muted-foreground">Primary</span>
              </div>
            </div>
          )}

          {/* Comparison Models */}
          {comparisonModels.map((model) => (
            <div
              key={model.id}
              className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50 group"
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

          {/* Add Comparison Button */}
          {comparisonModels.length < 3 && (
            <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="w-full mt-2">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Comparison
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Add Model for Comparison</DialogTitle>
                </DialogHeader>
                <Command className="rounded-lg border border-border">
                  <CommandInput 
                    placeholder="Search models..." 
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
                          className="cursor-pointer"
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
          <Button variant="ghost" className="w-full justify-between px-2 h-9">
            <span className="font-medium text-sm">Settings</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${settingsOpen ? "rotate-180" : ""}`} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-2 space-y-4">
          {/* Target */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Target Curve</Label>
              {selectedTarget !== "off" && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-6 h-6"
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
                <SelectTrigger className="bg-card">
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
              <ToggleGroup 
                type="single" 
                value={selectedTarget}
                onValueChange={(value) => value && onTargetChange(value)}
                className="justify-start"
              >
                {simpleTargetOptions.map((option) => (
                  <ToggleGroupItem
                    key={option.id}
                    value={option.id}
                    className="text-xs px-2.5"
                  >
                    {option.name}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            )}
          </div>

          {/* Channel Mode */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">Channel</Label>
            <ToggleGroup 
              type="single" 
              value={channelMode}
              onValueChange={(value) => value && onChannelModeChange(value as ChannelMode)}
              className="justify-start"
            >
              <ToggleGroupItem value="left" className="text-xs px-3">
                L
              </ToggleGroupItem>
              <ToggleGroupItem value="avg" className="text-xs px-3">
                Avg
              </ToggleGroupItem>
              <ToggleGroupItem value="right" className="text-xs px-3">
                R
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          {/* Smoothing */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Smoothing</Label>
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
              />
            ) : (
              <ToggleGroup 
                type="single" 
                value={smoothingPreset}
                onValueChange={(value) => value && onSmoothingPresetChange(value as SmoothingPreset)}
                className="justify-start"
              >
                <ToggleGroupItem value="low" className="text-xs px-2.5">
                  Low
                </ToggleGroupItem>
                <ToggleGroupItem value="medium" className="text-xs px-2.5">
                  Medium
                </ToggleGroupItem>
                <ToggleGroupItem value="high" className="text-xs px-2.5">
                  High
                </ToggleGroupItem>
              </ToggleGroup>
            )}
          </div>

          {/* Compensation - Pro only */}
          {isProMode && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Compensation</Label>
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
