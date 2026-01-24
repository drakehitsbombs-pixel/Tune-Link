import { useState, useMemo } from "react";
import { 
  Sparkles, 
  RotateCcw, 
  Download, 
  Loader2, 
  ChevronDown,
  Settings2,
  CheckCircle2,
  Copy,
  Check,
  Shield,
  Eye,
  EyeOff,
  AlertTriangle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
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
import {
  ExportFormat,
  exportFilters,
  downloadAsFile,
  getFormatName
} from "@/lib/exportFormats";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ViewerEQPanelProps {
  currentModel: ViewerModel | null;
  state: ViewerStateV2;
  targetCurve: TargetCurve | null;
  modelCurve: FrequencyPoint[] | null;
  residualError?: { avgError: number; maxError: number; rmsError: number } | null;
  onGoalChange: (goal: EQGoal | null) => void;
  onEQGenerated: (goal: EQGoal, result: EQResult, constraints: EQConstraints) => void;
  onEQReset: () => void;
  onConstraintsChange: (constraints: EQConstraints) => void;
  onPreventClippingChange: (prevent: boolean) => void;
  onShowPreviewChange: (show: boolean) => void;
}

const goalOptions: Array<{ id: EQGoal; label: string; description: string; icon: string }> = [
  { id: "warmth", label: "Add Warmth", description: "Bass shelf boost for fuller low-end", icon: "🔥" },
  { id: "harsh", label: "Reduce Harshness", description: "Dip 2–5 kHz upper-mids to reduce fatigue", icon: "🛡️" },
  { id: "vocal", label: "Clearer Vocals", description: "Gentle 1–3 kHz boost for articulation", icon: "🎤" },
  { id: "treble", label: "Soften Treble", description: "Dip 6–9 kHz for smoother highs", icon: "✨" },
  { id: "target", label: "Match Reference", description: "Fit response toward selected target curve", icon: "🎯" },
];

const exportFormats: { id: ExportFormat; label: string; description: string }[] = [
  { id: "eqapo", label: "Equalizer APO / Peace", description: "Windows system-wide EQ" },
  { id: "wavelet", label: "Wavelet", description: "Android parametric EQ" },
  { id: "graphic", label: "10-Band Graphic", description: "Universal fallback" },
];

export function ViewerEQPanel({
  currentModel,
  state,
  targetCurve,
  modelCurve,
  residualError,
  onGoalChange,
  onEQGenerated,
  onEQReset,
  onConstraintsChange,
  onPreventClippingChange,
  onShowPreviewChange,
}: ViewerEQPanelProps) {
  const [generating, setGenerating] = useState(false);
  const [constraintsOpen, setConstraintsOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("eqapo");
  const [copied, setCopied] = useState(false);
  
  const isProMode = state.mode === "pro";
  const hasResult = state.eqResult !== null && state.eqResult.filters.length > 0;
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

  // Get active preamp (auto if prevent clipping, else manual)
  const activePreamp = state.preventClipping ? recommendedPreamp : state.preamp;

  // Generate export preview
  const exportPreview = useMemo(() => {
    if (!state.eqResult?.filters || state.eqResult.filters.length === 0) {
      return { formatted: "", filename: "", extension: "" };
    }
    return exportFilters(state.eqResult.filters, exportFormat, activePreamp);
  }, [state.eqResult?.filters, exportFormat, activePreamp]);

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

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportPreview.formatted);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleDownload = () => {
    downloadAsFile(exportPreview.formatted, exportPreview.filename, exportPreview.extension);
    toast.success("Downloaded preset file");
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

                {/* Residual Error Indicator */}
                {residualError && targetCurve && (
                  <div className="p-3 rounded-lg bg-secondary/30 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Residual Error</span>
                      <span className={cn(
                        "font-mono font-medium",
                        residualError.avgError <= 2 ? "text-green-500" :
                        residualError.avgError <= 4 ? "text-amber-500" : "text-red-400"
                      )}>
                        ±{residualError.avgError} dB avg
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div 
                        className={cn(
                          "h-full transition-all",
                          residualError.avgError <= 2 ? "bg-green-500" :
                          residualError.avgError <= 4 ? "bg-amber-500" : "bg-red-400"
                        )}
                        style={{ width: `${Math.max(10, 100 - residualError.avgError * 10)}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground/70">
                      {residualError.avgError <= 2 
                        ? "Excellent match to target curve" 
                        : residualError.avgError <= 4 
                        ? "Good match, minor deviations remain" 
                        : "Fair match, consider adjusting constraints"}
                    </p>
                  </div>
                )}

                {/* Preview Toggle */}
                <div className="flex items-center justify-between">
                  <Label className="text-sm flex items-center gap-2">
                    {state.showEQPreview ? (
                      <Eye className="h-4 w-4 text-primary" />
                    ) : (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    )}
                    Show on graph
                  </Label>
                  <Switch
                    checked={state.showEQPreview}
                    onCheckedChange={onShowPreviewChange}
                  />
                </div>

                {/* Preamp with Clipping Safety */}
                <div className="p-3 rounded-lg bg-secondary/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm flex items-center gap-2">
                      <Shield className="h-4 w-4 text-primary" />
                      Preamp
                    </span>
                    <span className={cn(
                      "font-mono text-sm font-medium",
                      activePreamp < 0 ? "text-amber-500" : "text-muted-foreground"
                    )}>
                      {activePreamp > 0 ? "+" : ""}{activePreamp.toFixed(1)} dB
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Label className="text-xs text-muted-foreground">
                      Prevent clipping
                    </Label>
                    <Switch
                      checked={state.preventClipping}
                      onCheckedChange={onPreventClippingChange}
                    />
                  </div>
                  
                  {!state.preventClipping && recommendedPreamp < 0 && (
                    <div className="flex items-start gap-2 text-xs text-amber-500/90">
                      <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                      <span>
                        Recommended preamp: {recommendedPreamp.toFixed(1)} dB to prevent clipping
                      </span>
                    </div>
                  )}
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

                <Separator />

                {/* Export Section */}
                <div className="space-y-3">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide block">
                    Export Preset
                  </Label>
                  
                  {/* Format Tabs */}
                  <Tabs value={exportFormat} onValueChange={(v) => setExportFormat(v as ExportFormat)}>
                    <TabsList className="w-full grid grid-cols-3">
                      {exportFormats.map((format) => (
                        <TabsTrigger key={format.id} value={format.id} className="text-xs">
                          {format.id === "eqapo" ? "APO" : format.id === "wavelet" ? "Wavelet" : "10-Band"}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    
                    {exportFormats.map((format) => (
                      <TabsContent key={format.id} value={format.id} className="mt-3">
                        <p className="text-xs text-muted-foreground mb-2">
                          {format.description}
                        </p>
                      </TabsContent>
                    ))}
                  </Tabs>
                  
                  {/* Preview Box */}
                  <ScrollArea className="h-32 w-full rounded-md border border-border bg-background/50">
                    <pre className="p-3 text-xs font-mono text-muted-foreground whitespace-pre">
                      {exportPreview.formatted}
                    </pre>
                  </ScrollArea>
                  
                  {/* Export Actions */}
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1"
                      onClick={handleCopy}
                    >
                      {copied ? (
                        <>
                          <Check className="h-4 w-4 mr-2" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 mr-2" />
                          Copy
                        </>
                      )}
                    </Button>
                    <Button 
                      variant="default" 
                      size="sm" 
                      className="flex-1"
                      onClick={handleDownload}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>
                  </div>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
