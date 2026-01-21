import { useState } from "react";
import { Minus, Plus, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";

export type NormalizeOption = "off" | "1kHz" | "500Hz";

interface ProGraphSettingsProps {
  normalize: NormalizeOption;
  onNormalizeChange: (value: NormalizeOption) => void;
  deltaMode: boolean;
  onDeltaModeChange: (enabled: boolean) => void;
  showChannelMismatch: boolean;
  onShowChannelMismatchChange: (show: boolean) => void;
  canShowDelta: boolean; // Only when exactly 2 models are selected
}

export function ProGraphSettings({
  normalize,
  onNormalizeChange,
  deltaMode,
  onDeltaModeChange,
  showChannelMismatch,
  onShowChannelMismatchChange,
  canShowDelta,
}: ProGraphSettingsProps) {
  return (
    <TooltipProvider delayDuration={300}>
      <Popover>
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 px-2 gap-1.5">
                <Layers className="h-3.5 w-3.5" />
                <span className="text-xs">Pro</span>
              </Button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p className="text-xs">Pro graph settings</p>
          </TooltipContent>
        </Tooltip>
        <PopoverContent align="end" className="w-64 bg-card border-border">
          <div className="space-y-4">
            <div className="font-medium text-sm">Pro Graph Settings</div>
            
            {/* Normalize */}
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Normalize Curves</Label>
              <Select value={normalize} onValueChange={(v) => onNormalizeChange(v as NormalizeOption)}>
                <SelectTrigger className="h-8 text-xs bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border">
                  <SelectItem value="off">Off</SelectItem>
                  <SelectItem value="1kHz">At 1 kHz (default)</SelectItem>
                  <SelectItem value="500Hz">At 500 Hz</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">
                Aligns all curves to 0dB at the reference frequency
              </p>
            </div>
            
            <Separator />
            
            {/* Delta Mode */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-xs">Delta Mode (A−B)</Label>
                <p className="text-[10px] text-muted-foreground">
                  {canShowDelta 
                    ? "Show difference between two models" 
                    : "Select exactly 2 models to enable"}
                </p>
              </div>
              <Switch 
                checked={deltaMode} 
                onCheckedChange={onDeltaModeChange}
                disabled={!canShowDelta}
              />
            </div>
            
            <Separator />
            
            {/* Channel Mismatch */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-xs">Show L/R Channels</Label>
                <p className="text-[10px] text-muted-foreground">
                  Display L & R faintly behind average
                </p>
              </div>
              <Switch 
                checked={showChannelMismatch} 
                onCheckedChange={onShowChannelMismatchChange}
              />
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </TooltipProvider>
  );
}
