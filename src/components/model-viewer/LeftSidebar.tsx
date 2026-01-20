import { ChevronDown, Headphones, X } from "lucide-react";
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
import { useState } from "react";

interface LeftSidebarProps {
  isProMode: boolean;
}

const selectedModels = [
  { id: "hd600", name: "Sennheiser HD 600" },
];

export function LeftSidebar({ isProMode }: LeftSidebarProps) {
  const [modelsOpen, setModelsOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(true);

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
          {selectedModels.map((model) => (
            <div
              key={model.id}
              className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50 group"
            >
              <Headphones className="w-4 h-4 text-primary shrink-0" />
              <span className="text-sm flex-1 truncate">{model.name}</span>
              <Button variant="ghost" size="icon" className="w-6 h-6 opacity-0 group-hover:opacity-100 transition-opacity">
                <X className="w-3 h-3" />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" className="w-full mt-2" disabled>
            + Add Model
          </Button>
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
            <Select disabled>
              <SelectTrigger>
                <SelectValue placeholder="Harman 2019" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="harman2019">Harman 2019</SelectItem>
                <SelectItem value="harman2018">Harman 2018</SelectItem>
                <SelectItem value="diffuse">Diffuse Field</SelectItem>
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
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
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
