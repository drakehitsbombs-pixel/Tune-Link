import { AlertTriangle, Volume2, VolumeX } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface PreampControlProps {
  recommendedPreamp: number;
  preventClipping: boolean;
  onPreventClippingChange: (enabled: boolean) => void;
}

export function PreampControl({
  recommendedPreamp,
  preventClipping,
  onPreventClippingChange,
}: PreampControlProps) {
  const hasBoost = recommendedPreamp < 0;
  
  return (
    <div className={`rounded-lg p-3 border transition-colors ${
      hasBoost 
        ? preventClipping 
          ? "bg-green-500/10 border-green-500/30" 
          : "bg-amber-500/10 border-amber-500/30"
        : "bg-muted/30 border-border"
    }`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {hasBoost ? (
            preventClipping ? (
              <Volume2 className="w-4 h-4 text-green-500" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            )
          ) : (
            <Volume2 className="w-4 h-4 text-muted-foreground" />
          )}
          <div>
            <div className="flex items-center gap-2">
              <Label className="text-xs font-medium">Preamp</Label>
              {hasBoost && !preventClipping && (
                <Badge variant="outline" className="text-[10px] border-amber-500/50 text-amber-500">
                  Clipping risk
                </Badge>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground">
              {hasBoost 
                ? `Recommended: ${recommendedPreamp.toFixed(1)} dB`
                : "No preamp needed"}
            </p>
          </div>
        </div>
        
        {hasBoost && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={preventClipping}
                    onCheckedChange={onPreventClippingChange}
                    className="data-[state=checked]:bg-green-500"
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent side="left" className="text-xs max-w-[200px]">
                <p>Apply {recommendedPreamp.toFixed(1)} dB preamp to prevent distortion from boosted frequencies</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
      
      {hasBoost && preventClipping && (
        <div className="mt-2 pt-2 border-t border-green-500/20">
          <p className="text-xs text-green-500 flex items-center gap-1">
            <span className="font-mono font-medium">{recommendedPreamp.toFixed(1)} dB</span>
            preamp will be applied
          </p>
        </div>
      )}
    </div>
  );
}
