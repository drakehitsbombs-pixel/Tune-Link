import { useState } from "react";
import { Sparkles, Zap, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EQAssistantPanel } from "./EQAssistantPanel";
import { EQGoal, EQResult, EQConstraints } from "@/hooks/useEQGenerator";

interface BasicEQModeProps {
  onBack: () => void;
}

export function BasicEQMode({ onBack }: BasicEQModeProps) {
  const [isProMode] = useState(false);
  const [currentGoal, setCurrentGoal] = useState<EQGoal | undefined>(undefined);
  const [currentResult, setCurrentResult] = useState<EQResult | null>(null);
  const [constraints, setConstraints] = useState<EQConstraints>({
    bandCount: 8,
    maxGain: 6,
    qMin: 0.5,
    qMax: 6,
  });

  const handleEQGenerated = (goal: EQGoal, result: EQResult, newConstraints: EQConstraints) => {
    setCurrentGoal(goal);
    setCurrentResult(result);
    setConstraints(newConstraints);
  };

  const handleEQReset = () => {
    setCurrentGoal(undefined);
    setCurrentResult(null);
  };

  return (
    <div className="min-h-[calc(100vh-60px)] bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card/50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={onBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <div className="h-6 w-px bg-border" />
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <h1 className="font-display font-semibold">Basic EQ Mode</h1>
              </div>
            </div>
            <Badge variant="secondary">
              No Curve Loaded
            </Badge>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto">
          {/* Info Card */}
          <div className="bg-muted/50 rounded-lg p-4 mb-6 text-center">
            <Zap className="w-8 h-8 text-primary mx-auto mb-2" />
            <h2 className="font-medium mb-1">EQ Without Measurements</h2>
            <p className="text-sm text-muted-foreground">
              Generate preset EQ adjustments based on common preferences. 
              For best results, upload your headphone's measurement curve.
            </p>
          </div>

          {/* EQ Panel */}
          <div className="bg-card border border-border rounded-xl">
            <div className="p-3 border-b border-border">
              <span className="font-medium text-sm">EQ Assistant</span>
            </div>
            <EQAssistantPanel
              isProMode={isProMode}
              currentModel={null}
              target={null}
              initialGoal={currentGoal}
              initialResult={currentResult}
              initialConstraints={constraints}
              onGenerated={handleEQGenerated}
              onReset={handleEQReset}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
