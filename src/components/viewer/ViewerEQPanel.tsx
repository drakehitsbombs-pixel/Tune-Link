import { useState } from "react";
import { Sparkles, RotateCcw, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { ViewerStateV2, ViewerModel } from "@/hooks/useViewerStateV2";
import type { TargetCurve } from "@/types/audio";
import { EQGoal, EQResult, EQConstraints, useEQGenerator } from "@/hooks/useEQGenerator";
import { cn } from "@/lib/utils";

interface ViewerEQPanelProps {
  currentModel: ViewerModel | null;
  state: ViewerStateV2;
  targetCurve: TargetCurve | null;
  onGoalChange: (goal: EQGoal | null) => void;
  onEQGenerated: (goal: EQGoal, result: EQResult, constraints: EQConstraints) => void;
  onEQReset: () => void;
}

const goalOptions: Array<{ id: EQGoal; label: string; description: string }> = [
  { id: "target", label: "Match Target", description: "Match the selected reference curve" },
  { id: "bass", label: "Reduce Bass", description: "Tame excessive low-end energy" },
  { id: "harsh", label: "Reduce Harshness", description: "Tame sharp upper midrange" },
  { id: "vocal", label: "Vocal Clarity", description: "Enhance midrange presence" },
  { id: "sibilance", label: "Reduce Sibilance", description: "Tame harsh S sounds" },
];

export function ViewerEQPanel({
  currentModel,
  state,
  targetCurve,
  onGoalChange,
  onEQGenerated,
  onEQReset,
}: ViewerEQPanelProps) {
  const [generating, setGenerating] = useState(false);
  
  const hasResult = state.eqResult !== null;
  const hasGoal = state.eqGoal !== null;
  const canGenerate = currentModel !== null && hasGoal;

  const handleGoalSelect = (goal: EQGoal) => {
    if (state.eqGoal === goal) {
      onGoalChange(null);
    } else {
      onGoalChange(goal);
    }
  };

  const handleGenerate = async () => {
    if (!canGenerate || !state.eqGoal) return;
    
    setGenerating(true);
    
    // Simulate generation delay
    await new Promise(resolve => setTimeout(resolve, 800));
    
    // Mock EQ result
    const mockResult: EQResult = {
      filters: [
        { id: 1, type: "lowShelf", freq: 80, gain: 2.5, q: 0.7 },
        { id: 2, type: "peaking", freq: 250, gain: -1.5, q: 1.5 },
        { id: 3, type: "peaking", freq: 1200, gain: 1.0, q: 2.0 },
        { id: 4, type: "peaking", freq: 3000, gain: -2.0, q: 2.5 },
        { id: 5, type: "peaking", freq: 5500, gain: 1.5, q: 3.0 },
        { id: 6, type: "highShelf", freq: 8000, gain: -1.0, q: 0.7 },
      ],
      summary: ["Reduced harsh peak at 3kHz", "Added low-end warmth"],
    };
    
    onEQGenerated(state.eqGoal, mockResult, state.eqConstraints);
    setGenerating(false);
  };

  // Calculate preamp from filters
  const calculatedPreamp = state.eqResult
    ? -Math.max(0, ...state.eqResult.filters.map(f => f.gain))
    : 0;

  return (
    <div className="p-4 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h3 className="font-display font-semibold">EQ Assistant</h3>
        </div>
        {hasResult && (
          <Button variant="ghost" size="sm" onClick={onEQReset}>
            <RotateCcw className="h-3 w-3 mr-1" />
            Reset
          </Button>
        )}
      </div>

      {/* Goal Selection */}
      <section>
        <Label className="text-xs text-muted-foreground uppercase tracking-wide mb-3 block">
          What's your goal?
        </Label>
        <div className="flex flex-wrap gap-2">
          <TooltipProvider>
            {goalOptions.map((goal) => (
              <Tooltip key={goal.id}>
                <TooltipTrigger asChild>
                  <Badge
                    variant={state.eqGoal === goal.id ? "default" : "outline"}
                    className={cn(
                      "cursor-pointer transition-all",
                      state.eqGoal === goal.id
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-secondary"
                    )}
                    onClick={() => handleGoalSelect(goal.id)}
                  >
                    {goal.label}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-[200px]">
                  <p className="text-xs">{goal.description}</p>
                </TooltipContent>
              </Tooltip>
            ))}
          </TooltipProvider>
        </div>
      </section>

      <Separator />

      {/* Generate Button */}
      <Button
        className="w-full"
        size="lg"
        disabled={!canGenerate || generating}
        onClick={handleGenerate}
      >
        {generating ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4 mr-2" />
            Generate EQ
          </>
        )}
      </Button>

      {!currentModel && (
        <p className="text-xs text-center text-muted-foreground">
          Select a headphone model to generate EQ
        </p>
      )}

      {/* Results */}
      {hasResult && state.eqResult && (
        <>
          <Separator />
          
          <section className="space-y-4">
            <Label className="text-xs text-muted-foreground uppercase tracking-wide block">
              Generated Filters
            </Label>
            
            {/* Preamp */}
            <div className="p-3 rounded-lg bg-secondary/30 flex items-center justify-between">
              <span className="text-sm">Preamp (recommended)</span>
              <span className="font-mono text-sm font-medium">
                {calculatedPreamp > 0 ? "+" : ""}{calculatedPreamp.toFixed(1)} dB
              </span>
            </div>

            {/* Filter list */}
            <div className="space-y-2">
              {state.eqResult.filters.map((filter, idx) => (
                <div
                  key={idx}
                  className="p-2 rounded-md bg-secondary/20 grid grid-cols-4 gap-2 text-xs"
                >
                  <span className="text-muted-foreground capitalize">{filter.type}</span>
                  <span className="font-mono">{filter.freq >= 1000 ? `${(filter.freq/1000).toFixed(1)}k` : filter.freq}Hz</span>
                  <span className={cn(
                    "font-mono",
                    filter.gain > 0 ? "text-success" : filter.gain < 0 ? "text-destructive" : ""
                  )}>
                    {filter.gain > 0 ? "+" : ""}{filter.gain.toFixed(1)}dB
                  </span>
                  <span className="font-mono text-muted-foreground">Q:{filter.q.toFixed(1)}</span>
                </div>
              ))}
            </div>

            {/* Export */}
            <Button variant="outline" className="w-full" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export Preset
            </Button>
          </section>
        </>
      )}

      {/* Empty state guidance */}
      {!hasResult && hasGoal && (
        <div className="text-center py-4">
          <p className="text-sm text-muted-foreground">
            Click "Generate EQ" to create your preset
          </p>
        </div>
      )}

      {!hasResult && !hasGoal && currentModel && (
        <div className="text-center py-4">
          <p className="text-sm text-muted-foreground">
            Pick a goal, then generate EQ
          </p>
        </div>
      )}
    </div>
  );
}
