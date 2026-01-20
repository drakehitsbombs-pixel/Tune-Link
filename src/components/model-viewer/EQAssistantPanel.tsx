import { Zap, Copy, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface EQAssistantPanelProps {
  isProMode: boolean;
}

const goalChips = [
  { id: "bass", label: "More bass" },
  { id: "harsh", label: "Less harsh" },
  { id: "vocal", label: "More vocal clarity" },
  { id: "sibilance", label: "Less sibilance" },
  { id: "target", label: "Match target" },
];

export function EQAssistantPanel({ isProMode }: EQAssistantPanelProps) {
  return (
    <div className="h-full overflow-y-auto p-4 space-y-6">
      <div>
        <h3 className="font-display font-semibold text-lg flex items-center gap-2">
          <Zap className="w-5 h-5 text-primary" />
          EQ Assistant
        </h3>
        <p className="text-xs text-muted-foreground mt-1">
          Select a goal to generate an optimized EQ preset
        </p>
      </div>

      {/* Goal Chips */}
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">Goal</Label>
        <div className="flex flex-wrap gap-2">
          {goalChips.map((chip) => (
            <Badge
              key={chip.id}
              variant="outline"
              className="cursor-pointer hover:bg-primary/10 hover:border-primary/50 transition-colors"
            >
              {chip.label}
            </Badge>
          ))}
        </div>
      </div>

      {/* Constraints - Pro only */}
      {isProMode && (
        <div className="space-y-4 pt-2 border-t border-border">
          <Label className="text-xs text-muted-foreground">Constraints</Label>
          
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Band count</Label>
              <Input type="number" placeholder="10" disabled className="h-9" />
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-xs">Max gain (dB)</Label>
              <Input type="number" placeholder="12" disabled className="h-9" />
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-xs">Q range</Label>
              <div className="flex gap-2">
                <Input type="number" placeholder="0.5" disabled className="h-9" />
                <Input type="number" placeholder="10" disabled className="h-9" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Generate Button */}
      <Button className="w-full" size="lg" disabled>
        <Zap className="w-4 h-4 mr-2" />
        Generate EQ
      </Button>

      {/* Results Placeholder */}
      <div className="rounded-lg border border-dashed border-border p-6 text-center">
        <p className="text-sm text-muted-foreground">
          Generated EQ will appear here
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Select a goal and click Generate
        </p>
      </div>

      {/* Export Section */}
      <div className="space-y-2 pt-2 border-t border-border">
        <Label className="text-xs text-muted-foreground">Export</Label>
        <div className="flex gap-2">
          <Select disabled>
            <SelectTrigger className="flex-1">
              <SelectValue placeholder="Wavelet" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="wavelet">Wavelet</SelectItem>
              <SelectItem value="poweramp">Poweramp EQ</SelectItem>
              <SelectItem value="eqapo">Equalizer APO</SelectItem>
              <SelectItem value="peace">Peace</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" disabled>
            <Copy className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
