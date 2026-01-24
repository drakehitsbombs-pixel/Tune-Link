import { useState, useMemo } from "react";
import { 
  Sparkles, 
  RotateCcw, 
  Download, 
  Loader2, 
  ChevronDown,
  Settings2,
  CheckCircle2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { ViewerStateV2, ViewerModel } from "@/hooks/useViewerStateV2";
import type { TargetCurve, FrequencyPoint } from "@/types/audio";
import { 
  EQGoal, 
  EQResult, 
  EQConstraints, 
  DEFAULT_CONSTRAINTS,
  useEQGenerator, 
  formatFilterType, 
  formatFrequency,
  calculatePreamp 
} from "@/hooks/useEQGenerator";
import { cn } from "@/lib/utils";

interface ViewerEQPanelProps {
  currentModel: ViewerModel | null;
  state: ViewerStateV2;
  targetCurve: TargetCurve | null;
  modelCurve: FrequencyPoint[] | null;
  onGoalChange: (goal: EQGoal | null) => void;
  onEQGenerated: (goal: EQGoal, result: EQResult, constraints: EQConstraints) => void;
  onEQReset: () => void;
  onConstraintsChange: (constraints: EQConstraints) => void;
}

const goalOptions: Array<{ id: EQGoal; label: string; description: string; icon: string }> = [
  { id: "warmth", label: "Add Warmth", description: "Bass shelf boost for fuller low-end", icon: "🔥" },
  { id: "harsh", label: "Reduce Harshness", description: "Dip 2–5 kHz upper-mids to reduce fatigue", icon: "🛡️" },
  { id: "vocal", label: "Clearer Vocals", description: "Gentle 1–3 kHz boost for articulation", icon: "🎤" },
  { id: "treble", label: "Soften Treble", description: "Dip 6–9 kHz for smoother highs", icon: "✨" },
  { id: "target", label: "Match Reference", description: "Fit response toward selected target curve", icon: "🎯" },
];

export function ViewerEQPanel({
  currentModel,
  state,
  targetCurve,
  modelCurve,
  onGoalChange,
  onEQGenerated,
  onEQReset,
  onConstraintsChange,
}: ViewerEQPanelProps) {
  const [generating, setGenerating] = useState(false);
  const [constraintsOpen, setConstraintsOpen] = useState(false);
  
  const isProMode = state.mode === "pro";
  const hasResult = state.eqResult !== null;
  const hasGoal = state.eqGoal !== null;
  const canGenerate = currentModel !== null && hasGoal && modelCurve !== null;

  // Use the EQ generator hook
  const { generateEQ } = useEQGenerator({
    curve: modelCurve,
    target: targetCurve,
    constraints: state.eqConstraints,
  });

  // Calculate recommended preamp from filters
  const recommendedPreamp = useMemo(() => {
    if (!state.eqResult?.filters) return 0;
    return calculatePreamp(state.eqResult.filters);
  }, [state.eqResult?.filters]);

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
    
    // Small delay for UI feedback
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const result = generateEQ(state.eqGoal);
    
    if (result) {
      onEQGenerated(state.eqGoal, result, state.eqConstraints);
    }
    
    setGenerating(false);
  };

  const handleConstraintChange = (key: keyof EQConstraints, value: number) => {
    const newConstraints = { ...state.eqConstraints, [key]: value };
    onConstraintsChange(newConstraints);
  };

  const resetConstraints = () => {
    onConstraintsChange(DEFAULT_CONSTRAINTS);
  };

  return (
    <div className="p-4 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h3 className="font-display font-semibold">EQ Assistant</h3>
        </div>
        {hasResult && (
          <Button variant="ghost" size="sm" onClick={onEQReset} className="h-8">
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
            Reset
          </Button>
        )}
      </div>

      {/* Empty state */}
      {!currentModel && (
        <div className="text-center py-8 space-y-2">
          <p className="text-sm text-muted-foreground">
            Select a headphone model first
          </p>
          <p className="text-xs text-muted-foreground/70">
            Use the search or left panel to pick a model
          </p>
        </div>
      )}

      {currentModel && (
        <>
          {/* Goal Selection */}
          <section>
            <Label className="text-xs text-muted-foreground uppercase tracking-wide mb-3 block">
              What's your goal?
            </Label>
            <div className="flex flex-wrap gap-2">
              <TooltipProvider delayDuration={200}>
                {goalOptions.map((goal) => (
                  <Tooltip key={goal.id}>
                    <TooltipTrigger asChild>
                      <Badge
                        variant={state.eqGoal === goal.id ? "default" : "outline"}
                        className={cn(
                          "cursor-pointer transition-all px-3 py-1.5",
                          state.eqGoal === goal.id
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "hover:bg-secondary hover:border-primary/50"
                        )}
                        onClick={() => handleGoalSelect(goal.id)}
                      >
                        <span className="mr-1.5">{goal.icon}</span>
                        {goal.label}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-[220px]">
                      <p className="text-xs">{goal.description}</p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </TooltipProvider>
            </div>
          </section>

          {/* Constraints (Pro mode only) */}
          {isProMode && (
            <Collapsible open={constraintsOpen} onOpenChange={setConstraintsOpen}>
              <CollapsibleTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="w-full justify-between h-8 text-xs text-muted-foreground hover:text-foreground"
                >
                  <span className="flex items-center gap-1.5">
                    <Settings2 className="h-3.5 w-3.5" />
                    Constraints
                  </span>
                  <ChevronDown className={cn(
                    "h-3.5 w-3.5 transition-transform",
                    constraintsOpen && "rotate-180"
                  )} />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-3 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {/* Max Bands */}
                  <div className="space-y-2">
                    <Label className="text-xs">Max Bands</Label>
                    <div className="flex items-center gap-2">
                      <Slider
                        value={[state.eqConstraints.bandCount]}
                        onValueChange={([v]) => handleConstraintChange("bandCount", v)}
                        min={1}
                        max={12}
                        step={1}
                        className="flex-1"
                      />
                      <span className="text-xs font-mono w-6 text-right">
                        {state.eqConstraints.bandCount}
                      </span>
                    </div>
                  </div>

                  {/* Max Gain */}
                  <div className="space-y-2">
                    <Label className="text-xs">Max Gain (dB)</Label>
                    <div className="flex items-center gap-2">
                      <Slider
                        value={[state.eqConstraints.maxGain]}
                        onValueChange={([v]) => handleConstraintChange("maxGain", v)}
                        min={1}
                        max={12}
                        step={0.5}
                        className="flex-1"
                      />
                      <span className="text-xs font-mono w-8 text-right">
                        ±{state.eqConstraints.maxGain}
                      </span>
                    </div>
                  </div>

                  {/* Q Min */}
                  <div className="space-y-2">
                    <Label className="text-xs">Q Min</Label>
                    <div className="flex items-center gap-2">
                      <Slider
                        value={[state.eqConstraints.qMin]}
                        onValueChange={([v]) => handleConstraintChange("qMin", Math.min(v, state.eqConstraints.qMax - 0.1))}
                        min={0.1}
                        max={4}
                        step={0.1}
                        className="flex-1"
                      />
                      <span className="text-xs font-mono w-6 text-right">
                        {state.eqConstraints.qMin.toFixed(1)}
                      </span>
                    </div>
                  </div>

                  {/* Q Max */}
                  <div className="space-y-2">
                    <Label className="text-xs">Q Max</Label>
                    <div className="flex items-center gap-2">
                      <Slider
                        value={[state.eqConstraints.qMax]}
                        onValueChange={([v]) => handleConstraintChange("qMax", Math.max(v, state.eqConstraints.qMin + 0.1))}
                        min={1}
                        max={12}
                        step={0.5}
                        className="flex-1"
                      />
                      <span className="text-xs font-mono w-6 text-right">
                        {state.eqConstraints.qMax.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>

                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={resetConstraints}
                  className="h-7 text-xs"
                >
                  Reset to defaults
                </Button>
              </CollapsibleContent>
            </Collapsible>
          )}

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

          {/* Guidance */}
          {!hasResult && !hasGoal && (
            <p className="text-xs text-center text-muted-foreground">
              Pick a goal, then generate EQ
            </p>
          )}

          {!hasResult && hasGoal && state.eqGoal === "target" && !targetCurve && (
            <p className="text-xs text-center text-amber-500/90">
              Select a target curve from the left panel first
            </p>
          )}

          {/* Results */}
          {hasResult && state.eqResult && (
            <>
              <Separator />
              
              <section className="space-y-4">
                {/* Summary */}
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                    What Changed
                  </Label>
                  <ul className="space-y-1.5 text-sm text-muted-foreground">
                    {state.eqResult.summary.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-primary mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Preamp */}
                <div className="p-3 rounded-lg bg-secondary/40 flex items-center justify-between">
                  <span className="text-sm">Preamp</span>
                  <span className={cn(
                    "font-mono text-sm font-medium",
                    recommendedPreamp < 0 ? "text-amber-500" : "text-muted-foreground"
                  )}>
                    {recommendedPreamp > 0 ? "+" : ""}{recommendedPreamp.toFixed(1)} dB
                  </span>
                </div>

                {/* Filter list */}
                <div>
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide mb-2 block">
                    Generated Filters ({state.eqResult.filters.length})
                  </Label>
                  <div className="space-y-1.5">
                    {state.eqResult.filters.map((filter) => (
                      <div
                        key={filter.id}
                        className="p-2.5 rounded-md bg-secondary/30 grid grid-cols-4 gap-2 text-xs items-center"
                      >
                        <span className="text-muted-foreground font-medium">
                          {formatFilterType(filter.type)}
                        </span>
                        <span className="font-mono">
                          {formatFrequency(filter.freq)} Hz
                        </span>
                        <span className={cn(
                          "font-mono font-medium",
                          filter.gain > 0 ? "text-green-500" : filter.gain < 0 ? "text-red-400" : ""
                        )}>
                          {filter.gain > 0 ? "+" : ""}{filter.gain.toFixed(1)} dB
                        </span>
                        <span className="font-mono text-muted-foreground">
                          Q {filter.q.toFixed(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Export */}
                <Button variant="outline" className="w-full" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Export Preset
                </Button>
              </section>
            </>
          )}

          {/* No filters generated */}
          {hasResult && state.eqResult && state.eqResult.filters.length === 0 && (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground">
                No filters needed for this goal
              </p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                The response already matches well
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
