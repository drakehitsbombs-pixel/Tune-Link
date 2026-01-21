import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ResidualErrorDisplayProps {
  averageError: number;
  maxError: number;
  rmsError: number;
  hasTarget: boolean;
}

export function ResidualErrorDisplay({
  averageError,
  maxError,
  rmsError,
  hasTarget,
}: ResidualErrorDisplayProps) {
  if (!hasTarget) {
    return null;
  }
  
  // Determine quality level based on average error
  const getQualityLevel = (error: number) => {
    if (error < 1) return { label: "Excellent", color: "text-green-500", bg: "bg-green-500/10" };
    if (error < 2) return { label: "Good", color: "text-blue-500", bg: "bg-blue-500/10" };
    if (error < 3) return { label: "Fair", color: "text-amber-500", bg: "bg-amber-500/10" };
    return { label: "Poor", color: "text-red-400", bg: "bg-red-500/10" };
  };
  
  const quality = getQualityLevel(averageError);
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={`rounded-lg p-3 border border-border ${quality.bg} cursor-help`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {averageError < 2 ? (
                  <TrendingDown className={`w-4 h-4 ${quality.color}`} />
                ) : averageError > 3 ? (
                  <TrendingUp className="w-4 h-4 text-red-400" />
                ) : (
                  <Minus className="w-4 h-4 text-amber-500" />
                )}
                <div>
                  <p className="text-xs font-medium">Target Match</p>
                  <p className="text-[10px] text-muted-foreground">
                    Avg. deviation from target
                  </p>
                </div>
              </div>
              <div className="text-right">
                <Badge variant="outline" className={`${quality.color} border-current`}>
                  {quality.label}
                </Badge>
                <p className={`text-sm font-mono font-medium mt-1 ${quality.color}`}>
                  ±{averageError.toFixed(1)} dB
                </p>
              </div>
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs space-y-1">
          <p>Average deviation: <span className="font-mono">{averageError.toFixed(2)} dB</span></p>
          <p>Max deviation: <span className="font-mono">{maxError.toFixed(2)} dB</span></p>
          <p>RMS error: <span className="font-mono">{rmsError.toFixed(2)} dB</span></p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
