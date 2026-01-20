import { ChevronDown, Headphones, X, Plus, Ear, Search } from "lucide-react";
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
import { useState, useMemo } from "react";
import { HeadphoneModel, TargetsData } from "@/types/audio";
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
}

export function LeftSidebar({ 
  isProMode, 
  currentModel, 
  comparisonModels,
  onAddComparison,
  onRemoveComparison,
  selectedTarget,
  onTargetChange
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
            <Label className="text-xs text-muted-foreground">Target Curve</Label>
            <Select value={selectedTarget} onValueChange={onTargetChange}>
              <SelectTrigger className="bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                {Object.values(targets).map((target) => (
                  <SelectItem key={target.id} value={target.id}>
                    {target.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Smoothing - Pro only */}
          {isProMode && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs text-muted-foreground">Smoothing</Label>
                <span className="text-xs text-muted-foreground">1/12 oct</span>
              </div>
              <Slider defaultValue={[50]} max={100} step={1} disabled />
            </div>
          )}

          {/* Channel Toggle - Pro only */}
          {isProMode && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Channel</Label>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch id="left" disabled />
                  <Label htmlFor="left" className="text-xs">Left</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch id="right" defaultChecked disabled />
                  <Label htmlFor="right" className="text-xs">Right</Label>
                </div>
              </div>
            </div>
          )}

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
