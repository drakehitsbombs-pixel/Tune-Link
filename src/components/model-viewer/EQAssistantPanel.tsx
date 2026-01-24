import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Zap, Copy, RotateCcw, Check, Info, Download, FileText, Lightbulb, HelpCircle, Save, Eye, EyeOff, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { HeadphoneModel, TargetCurve } from "@/types/audio";
import { 
  useEQGenerator, 
  EQGoal, 
  EQResult, 
  EQConstraints,
  EQFilter,
  FilterType,
  formatFilterType,
  formatFrequency 
} from "@/hooks/useEQGenerator";
import {
  exportFilters,
  downloadAsFile,
  getFormatName,
  ExportFormat
} from "@/lib/exportFormats";
import { useAuthContext } from "@/contexts/AuthContext";
import { ChannelMode } from "@/hooks/useFrequencyGraph";
import { toast } from "sonner";
import { FilterEditor } from "@/components/eq/FilterEditor";
import { PreampControl } from "@/components/eq/PreampControl";
import { ResidualErrorDisplay } from "@/components/eq/ResidualErrorDisplay";
import { calculatePreamp, calculateResidualError, applyCorrectedCurve } from "@/lib/eqProcessor";

interface EQAssistantPanelProps {
  isProMode: boolean;
  currentModel: HeadphoneModel | null;
  target: TargetCurve | null;
  initialGoal?: EQGoal;
  initialResult?: EQResult | null;
  initialConstraints?: EQConstraints;
  onGenerated?: (goal: EQGoal, result: EQResult, constraints: EQConstraints) => void;
  onReset?: () => void;
  onSaveTune?: () => void;
}

// Friendly goal labels with technical descriptions
const goalChips: { id: EQGoal; label: string; technicalLabel: string; description: string }[] = [
  { id: "warmth", label: "Add warmth", technicalLabel: "Low shelf boost", description: "Boost low frequencies for richer bass" },
  { id: "harsh", label: "Reduce harshness", technicalLabel: "2-5kHz cut", description: "Cut fatiguing frequencies for smoother sound" },
  { id: "vocal", label: "Clearer vocals", technicalLabel: "1-3kHz boost", description: "Enhance vocal presence and clarity" },
  { id: "treble", label: "Soften treble", technicalLabel: "6-9kHz cut", description: "Reduce sharp S and T sounds" },
  { id: "target", label: "Match reference", technicalLabel: "Target match", description: "Adjust to match your selected reference curve" },
];

const exportFormats: { id: ExportFormat; label: string }[] = [
  { id: "eqapo", label: "Equalizer APO / Peace" },
  { id: "wavelet", label: "Wavelet" },
  { id: "graphic", label: "10-Band Graphic EQ" },
];

// Tooltip helper
function HelpTooltip({ content }: { content: string }) {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <HelpCircle className="w-3 h-3 text-muted-foreground/60 hover:text-muted-foreground cursor-help transition-colors" />
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-[200px] text-xs">
          <p>{content}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function EQAssistantPanel({ 
  isProMode, 
  currentModel, 
  target,
  initialGoal,
  initialResult,
  initialConstraints,
  onGenerated,
  onReset,
  onSaveTune
}: EQAssistantPanelProps) {
  const navigate = useNavigate();
  const { user } = useAuthContext();
  const [selectedGoal, setSelectedGoal] = useState<EQGoal | null>(initialGoal || null);
  const [result, setResult] = useState<EQResult | null>(initialResult || null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>("eqapo");
  
  const [constraints, setConstraints] = useState<EQConstraints>(
    initialConstraints || {
      bandCount: 8,
      maxGain: 6,
      qMin: 0.5,
      qMax: 6,
    }
  );
  
  // Pro mode: manual editing state
  const [editableFilters, setEditableFilters] = useState<EQFilter[]>([]);
  const [preventClipping, setPreventClipping] = useState(true);
  const [showPreview, setShowPreview] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (initialGoal) setSelectedGoal(initialGoal);
    if (initialResult) {
      setResult(initialResult);
      setEditableFilters(initialResult.filters);
    }
    if (initialConstraints) setConstraints(initialConstraints);
  }, [initialGoal, initialResult, initialConstraints]);

  // Get averaged curve for EQ generation
  const modelCurve = useMemo(() => {
    if (!currentModel?.curves) return null;
    const left = currentModel.curves.left || [];
    const right = currentModel.curves.right || [];
    if (left.length === 0) return right;
    if (right.length === 0) return left;
    return left.map((point, i) => ({
      freq: point.freq,
      db: (point.db + (right[i]?.db ?? point.db)) / 2
    }));
  }, [currentModel?.curves]);

  const { generateEQ } = useEQGenerator({
    curve: modelCurve,
    target,
    constraints
  });
  
  // Get averaged curve for calculations
  const averagedCurve = useMemo(() => {
    if (!currentModel) return [];
    return currentModel.curves.left.map((point, i) => ({
      freq: point.freq,
      db: (point.db + (currentModel.curves.right[i]?.db ?? point.db)) / 2
    }));
  }, [currentModel]);
  
  // Current working filters (either from result or manual edits)
  const workingFilters = useMemo(() => {
    return isEditing ? editableFilters : (result?.filters || []);
  }, [isEditing, editableFilters, result]);
  
  // Calculate preamp recommendation
  const recommendedPreamp = useMemo(() => {
    return calculatePreamp(workingFilters);
  }, [workingFilters]);
  
  // Calculate residual error (only meaningful with target)
  const residualError = useMemo(() => {
    if (!target || averagedCurve.length === 0) {
      return { averageError: 0, maxError: 0, rmsError: 0 };
    }
    const correctedCurve = applyCorrectedCurve(averagedCurve, workingFilters);
    return calculateResidualError(correctedCurve, target.curve);
  }, [averagedCurve, workingFilters, target]);
  
  // Handle filter changes in edit mode
  const handleFiltersChange = useCallback((filters: EQFilter[]) => {
    setEditableFilters(filters);
    // Update result with edited filters
    if (result) {
      setResult({ ...result, filters });
      if (selectedGoal) {
        onGenerated?.(selectedGoal, { ...result, filters }, constraints);
      }
    }
  }, [result, selectedGoal, constraints, onGenerated]);
  
  // Start editing (Pro mode only)
  const handleStartEditing = useCallback(() => {
    if (result) {
      setEditableFilters([...result.filters]);
    }
    setIsEditing(true);
  }, [result]);
  
  // Stop editing
  const handleStopEditing = useCallback(() => {
    setIsEditing(false);
    if (result && editableFilters.length > 0) {
      setResult({ ...result, filters: editableFilters });
    }
  }, [result, editableFilters]);

  const handleGoalSelect = (goalId: EQGoal) => {
    setSelectedGoal(goalId === selectedGoal ? null : goalId);
  };

  const handleGenerate = () => {
    if (!selectedGoal || !currentModel) return;
    
    setIsGenerating(true);
    setIsEditing(false);
    
    setTimeout(() => {
      const eqResult = generateEQ(selectedGoal);
      setResult(eqResult);
      setEditableFilters(eqResult?.filters || []);
      setIsGenerating(false);
      
      if (eqResult && eqResult.filters.length > 0) {
        toast.success(`Generated ${eqResult.filters.length} EQ adjustments`);
        onGenerated?.(selectedGoal, eqResult, constraints);
      }
    }, 300);
  };

  const handleReset = () => {
    setResult(null);
    setSelectedGoal(null);
    setEditableFilters([]);
    setIsEditing(false);
    onReset?.();
  };

  const handleCopyExport = async () => {
    if (!result || result.filters.length === 0) return;
    
    const exported = exportFilters(result.filters, selectedFormat);
    
    try {
      await navigator.clipboard.writeText(exported.formatted);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleDownload = () => {
    if (!result || result.filters.length === 0) return;
    
    const exported = exportFilters(result.filters, selectedFormat);
    downloadAsFile(exported.formatted, exported.filename, exported.extension);
    toast.success(`Downloaded ${exported.filename}.${exported.extension}`);
  };

  const updateConstraint = (key: keyof EQConstraints, value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      setConstraints(prev => ({ ...prev, [key]: numValue }));
    }
  };

  const canGenerate = selectedGoal && currentModel && (selectedGoal !== "target" || target);

  const exportPreview = result && result.filters.length > 0 
    ? exportFilters(result.filters, selectedFormat).formatted 
    : "";

  return (
    <div className="h-full overflow-y-auto p-4 space-y-5">
      <div>
        <h3 className="font-display font-semibold text-lg flex items-center gap-2">
          <Zap className="w-5 h-5 text-primary" />
          EQ Assistant
        </h3>
        <p className="text-xs text-muted-foreground mt-1">
          Choose what you want to improve
        </p>
      </div>

      {/* Empty state when no model */}
      {!currentModel && (
        <div className="rounded-lg border border-dashed border-border p-6 text-center animate-in fade-in duration-300">
          <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6 text-muted-foreground" />
          </div>
          <p className="text-sm text-muted-foreground">No headphone selected</p>
          <p className="text-xs text-muted-foreground mt-1">
            Search and select a model to get started
          </p>
        </div>
      )}

      {currentModel && (
        <>
          {/* Goal Chips */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Label className="text-xs text-muted-foreground">What do you want?</Label>
            </div>
            <div className="flex flex-wrap gap-2">
              <TooltipProvider delayDuration={400}>
                {goalChips.map((chip) => (
                  <Tooltip key={chip.id}>
                    <TooltipTrigger asChild>
                      <Badge
                        variant={selectedGoal === chip.id ? "default" : "outline"}
                        className={`cursor-pointer transition-all duration-200 ${
                          selectedGoal === chip.id 
                            ? "bg-primary text-primary-foreground scale-105" 
                            : "hover:bg-primary/10 hover:border-primary/50 hover:scale-102"
                        }`}
                        onClick={() => handleGoalSelect(chip.id)}
                      >
                        {chip.label}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="text-xs">
                      <p className="font-medium">{chip.technicalLabel}</p>
                      <p className="text-muted-foreground">{chip.description}</p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </TooltipProvider>
            </div>
            
            {selectedGoal === "target" && !target && (
              <p className="text-xs text-amber-500 flex items-center gap-1 mt-2 animate-in fade-in duration-200">
                <Info className="w-3 h-3" />
                Select a reference curve from Graph Options first
              </p>
            )}
          </div>

          {/* Constraints - Pro only */}
          {isProMode && (
            <div className="space-y-3 pt-3 border-t border-border animate-in fade-in duration-200">
              <Label className="text-xs text-muted-foreground">Advanced Settings</Label>
              
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <Label className="text-xs">Max bands</Label>
                    <HelpTooltip content="Maximum number of EQ filters to generate. More bands = more precise, but harder to apply manually." />
                  </div>
                  <Input 
                    type="number" 
                    value={constraints.bandCount}
                    onChange={(e) => updateConstraint("bandCount", e.target.value)}
                    min={1}
                    max={20}
                    className="h-9 transition-colors" 
                  />
                </div>
                
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <Label className="text-xs">Max boost/cut</Label>
                    <HelpTooltip content="Gain limit in dB. Higher values allow more correction but may cause distortion." />
                  </div>
                  <Input 
                    type="number" 
                    value={constraints.maxGain}
                    onChange={(e) => updateConstraint("maxGain", e.target.value)}
                    min={1}
                    max={15}
                    step={0.5}
                    className="h-9 transition-colors" 
                  />
                </div>
                
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <Label className="text-xs">Q range</Label>
                    <HelpTooltip content="Q controls filter width. Low Q = wide/gentle, High Q = narrow/surgical." />
                  </div>
                  <div className="flex gap-2">
                    <Input 
                      type="number" 
                      value={constraints.qMin}
                      onChange={(e) => updateConstraint("qMin", e.target.value)}
                      min={0.1}
                      max={constraints.qMax}
                      step={0.1}
                      className="h-9 transition-colors" 
                      placeholder="Min"
                    />
                    <Input 
                      type="number" 
                      value={constraints.qMax}
                      onChange={(e) => updateConstraint("qMax", e.target.value)}
                      min={constraints.qMin}
                      max={20}
                      step={0.1}
                      className="h-9 transition-colors" 
                      placeholder="Max"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Generate Button */}
          <Button 
            className="w-full transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]" 
            size="lg" 
            disabled={!canGenerate || isGenerating}
            onClick={handleGenerate}
          >
            <Zap className="w-4 h-4 mr-2" />
            {isGenerating ? "Generating..." : "Generate EQ"}
          </Button>

          {/* Results */}
          {result ? (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              {/* Residual Error - show when targeting */}
              {selectedGoal === "target" && target && (
                <ResidualErrorDisplay
                  averageError={residualError.averageError}
                  maxError={residualError.maxError}
                  rmsError={residualError.rmsError}
                  hasTarget={true}
                />
              )}
              
              {/* Preamp Control */}
              {workingFilters.length > 0 && (
                <PreampControl
                  recommendedPreamp={recommendedPreamp}
                  preventClipping={preventClipping}
                  onPreventClippingChange={setPreventClipping}
                />
              )}
              
              {/* Pro Mode: Edit Toggle */}
              {isProMode && workingFilters.length > 0 && (
                <div className="flex items-center justify-between">
                  <Label className="text-xs text-muted-foreground">
                    {isEditing ? "Editing filters" : "Generated filters"}
                  </Label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={isEditing ? handleStopEditing : handleStartEditing}
                    className="h-7 text-xs"
                  >
                    <Settings2 className="w-3 h-3 mr-1" />
                    {isEditing ? "Done Editing" : "Edit Manually"}
                  </Button>
                </div>
              )}
              
              {/* Filters Display - Pro Mode Editing or Simple Mode View */}
              {isProMode && isEditing ? (
                <FilterEditor
                  filters={editableFilters}
                  onFiltersChange={handleFiltersChange}
                  maxBands={constraints.bandCount}
                />
              ) : workingFilters.length > 0 ? (
                <div className="rounded-lg border border-border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead className="w-12 text-xs">#</TableHead>
                        <TableHead className="text-xs">Type</TableHead>
                        <TableHead className="text-xs">Freq</TableHead>
                        <TableHead className="text-xs">
                          <span className="flex items-center gap-1">
                            Gain
                            {isProMode && <HelpTooltip content="Amount of boost (+) or cut (-) in decibels" />}
                          </span>
                        </TableHead>
                        <TableHead className="text-xs">
                          <span className="flex items-center gap-1">
                            Q
                            {isProMode && <HelpTooltip content="Filter width. Higher Q = narrower, more precise adjustment" />}
                          </span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {workingFilters.map((filter) => (
                        <TableRow key={filter.id} className="transition-colors">
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {filter.id}
                          </TableCell>
                          <TableCell className="text-xs">
                            {formatFilterType(filter.type)}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {formatFrequency(filter.freq)}
                          </TableCell>
                          <TableCell className={`font-mono text-xs ${
                            filter.gain > 0 ? "text-green-500" : filter.gain < 0 ? "text-red-400" : ""
                          }`}>
                            {filter.gain > 0 ? "+" : ""}{filter.gain}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {filter.q}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border p-4 text-center">
                  <Check className="w-8 h-8 text-green-500 mx-auto mb-2" />
                  <p className="text-sm font-medium">No adjustments needed!</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Your headphones already match this goal
                  </p>
                </div>
              )}

              {/* Summary */}
              <div className="rounded-lg bg-muted/30 p-3 space-y-2">
                <Label className="text-xs text-muted-foreground">What changed</Label>
                <ul className="space-y-1">
                  {result.summary.map((item, i) => (
                    <li key={i} className="text-xs flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Save Tune Button */}
              {result.filters.length > 0 && (
                <Button 
                  className="w-full transition-all hover:scale-[1.02]" 
                  onClick={() => {
                    if (!user) {
                      toast.error("Sign in to save tunes");
                      navigate("/auth");
                      return;
                    }
                    onSaveTune?.();
                  }}
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Tune
                </Button>
              )}

              {/* Reset Button */}
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full transition-all hover:bg-destructive/10 hover:border-destructive/50"
                onClick={handleReset}
              >
                <RotateCcw className="w-3 h-3 mr-2" />
                Start Over
              </Button>

              {/* Export Section */}
              {result.filters.length > 0 && (
                <div className="space-y-3 pt-3 border-t border-border">
                  <Label className="text-xs text-muted-foreground">Export to your EQ app</Label>
                  
                  <Tabs value={selectedFormat} onValueChange={(v) => setSelectedFormat(v as ExportFormat)}>
                    <TabsList className="w-full grid grid-cols-3 h-auto">
                      {exportFormats.map((format) => (
                        <TabsTrigger 
                          key={format.id} 
                          value={format.id}
                          className="text-xs py-1.5 px-2 transition-all"
                        >
                          {format.id === "eqapo" ? "APO" : 
                           format.id === "wavelet" ? "Wavelet" : "Graphic"}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    
                    {exportFormats.map((format) => (
                      <TabsContent key={format.id} value={format.id} className="mt-3 animate-in fade-in duration-200">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                              {getFormatName(format.id)}
                            </span>
                          </div>
                          <Textarea
                            readOnly
                            value={exportPreview}
                            className="font-mono text-xs h-32 resize-none bg-muted/30"
                          />
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 transition-all hover:bg-primary/10"
                              onClick={handleCopyExport}
                            >
                              {copied ? (
                                <Check className="w-3 h-3 mr-2 text-green-500" />
                              ) : (
                                <Copy className="w-3 h-3 mr-2" />
                              )}
                              Copy
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 transition-all hover:bg-primary/10"
                              onClick={handleDownload}
                            >
                              <Download className="w-3 h-3 mr-2" />
                              Download
                            </Button>
                          </div>
                        </div>
                      </TabsContent>
                    ))}
                  </Tabs>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border p-6 text-center animate-in fade-in duration-300">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <Lightbulb className="w-6 h-6 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">
                Pick a goal, then generate EQ
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                We'll create adjustments tailored to your headphones
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
