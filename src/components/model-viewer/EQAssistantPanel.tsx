import { useState } from "react";
import { Zap, Copy, RotateCcw, Check, Info } from "lucide-react";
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
import { HeadphoneModel, TargetCurve } from "@/types/audio";
import { 
  useEQGenerator, 
  EQGoal, 
  EQResult, 
  EQConstraints, 
  EQFilter,
  formatFilterType,
  formatFrequency 
} from "@/hooks/useEQGenerator";
import { toast } from "sonner";

interface EQAssistantPanelProps {
  isProMode: boolean;
  currentModel: HeadphoneModel | null;
  target: TargetCurve | null;
}

const goalChips: { id: EQGoal; label: string; description: string }[] = [
  { id: "bass", label: "More bass", description: "Add warmth and low-end impact" },
  { id: "harsh", label: "Less harsh", description: "Reduce fatiguing upper mids" },
  { id: "vocal", label: "More vocal clarity", description: "Bring vocals forward" },
  { id: "sibilance", label: "Less sibilance", description: "Tame harsh S and T sounds" },
  { id: "target", label: "Match target", description: "Adjust to match selected target curve" },
];

export function EQAssistantPanel({ isProMode, currentModel, target }: EQAssistantPanelProps) {
  const [selectedGoal, setSelectedGoal] = useState<EQGoal | null>(null);
  const [result, setResult] = useState<EQResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  
  // Constraints state
  const [constraints, setConstraints] = useState<EQConstraints>({
    bandCount: 8,
    maxGain: 6,
    qMin: 0.5,
    qMax: 6,
  });

  const { generateEQ } = useEQGenerator({
    currentModel,
    target,
    constraints
  });

  const handleGoalSelect = (goalId: EQGoal) => {
    setSelectedGoal(goalId === selectedGoal ? null : goalId);
  };

  const handleGenerate = () => {
    if (!selectedGoal || !currentModel) return;
    
    setIsGenerating(true);
    
    // Simulate a brief delay for UX
    setTimeout(() => {
      const eqResult = generateEQ(selectedGoal);
      setResult(eqResult);
      setIsGenerating(false);
      
      if (eqResult && eqResult.filters.length > 0) {
        toast.success(`Generated ${eqResult.filters.length} EQ filters`);
      }
    }, 300);
  };

  const handleReset = () => {
    setResult(null);
    setSelectedGoal(null);
  };

  const handleCopy = () => {
    if (!result) return;
    
    const text = result.filters.map(f => 
      `Filter ${f.id}: ${formatFilterType(f.type)} @ ${formatFrequency(f.freq)} Hz, ${f.gain > 0 ? '+' : ''}${f.gain} dB, Q=${f.q}`
    ).join('\n');
    
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const updateConstraint = (key: keyof EQConstraints, value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      setConstraints(prev => ({ ...prev, [key]: numValue }));
    }
  };

  const canGenerate = selectedGoal && currentModel && (selectedGoal !== "target" || target);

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
          <TooltipProvider>
            {goalChips.map((chip) => (
              <Tooltip key={chip.id}>
                <TooltipTrigger asChild>
                  <Badge
                    variant={selectedGoal === chip.id ? "default" : "outline"}
                    className={`cursor-pointer transition-colors ${
                      selectedGoal === chip.id 
                        ? "bg-primary text-primary-foreground" 
                        : "hover:bg-primary/10 hover:border-primary/50"
                    }`}
                    onClick={() => handleGoalSelect(chip.id)}
                  >
                    {chip.label}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">{chip.description}</p>
                </TooltipContent>
              </Tooltip>
            ))}
          </TooltipProvider>
        </div>
        
        {selectedGoal === "target" && !target && (
          <p className="text-xs text-amber-500 flex items-center gap-1 mt-2">
            <Info className="w-3 h-3" />
            Select a target curve from the sidebar first
          </p>
        )}
      </div>

      {/* Constraints - Pro only */}
      {isProMode && (
        <div className="space-y-4 pt-2 border-t border-border">
          <Label className="text-xs text-muted-foreground">Constraints</Label>
          
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Band count (max)</Label>
              <Input 
                type="number" 
                value={constraints.bandCount}
                onChange={(e) => updateConstraint("bandCount", e.target.value)}
                min={1}
                max={20}
                className="h-9" 
              />
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-xs">Max gain (±dB)</Label>
              <Input 
                type="number" 
                value={constraints.maxGain}
                onChange={(e) => updateConstraint("maxGain", e.target.value)}
                min={1}
                max={15}
                step={0.5}
                className="h-9" 
              />
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-xs">Q range</Label>
              <div className="flex gap-2">
                <Input 
                  type="number" 
                  value={constraints.qMin}
                  onChange={(e) => updateConstraint("qMin", e.target.value)}
                  min={0.1}
                  max={constraints.qMax}
                  step={0.1}
                  className="h-9" 
                  placeholder="Min"
                />
                <Input 
                  type="number" 
                  value={constraints.qMax}
                  onChange={(e) => updateConstraint("qMax", e.target.value)}
                  min={constraints.qMin}
                  max={20}
                  step={0.1}
                  className="h-9" 
                  placeholder="Max"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Generate Button */}
      <Button 
        className="w-full" 
        size="lg" 
        disabled={!canGenerate || isGenerating}
        onClick={handleGenerate}
      >
        <Zap className="w-4 h-4 mr-2" />
        {isGenerating ? "Generating..." : "Generate EQ"}
      </Button>

      {/* Results */}
      {result ? (
        <div className="space-y-4">
          {/* Filters Table */}
          {result.filters.length > 0 ? (
            <div className="rounded-lg border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="w-12 text-xs">#</TableHead>
                    <TableHead className="text-xs">Type</TableHead>
                    <TableHead className="text-xs">Freq</TableHead>
                    <TableHead className="text-xs">Gain</TableHead>
                    <TableHead className="text-xs">Q</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.filters.map((filter) => (
                    <TableRow key={filter.id}>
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
              <p className="text-sm text-muted-foreground">No filters needed</p>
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

          {/* Reset Button */}
          <Button 
            variant="outline" 
            size="sm" 
            className="w-full"
            onClick={handleReset}
          >
            <RotateCcw className="w-3 h-3 mr-2" />
            Reset EQ
          </Button>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Generated EQ will appear here
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Select a goal and click Generate
          </p>
        </div>
      )}

      {/* Export Section */}
      {result && result.filters.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-border">
          <Label className="text-xs text-muted-foreground">Export</Label>
          <div className="flex gap-2">
            <Select defaultValue="wavelet">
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
            <Button 
              variant="outline" 
              size="icon"
              onClick={handleCopy}
            >
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
