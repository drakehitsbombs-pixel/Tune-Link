import { useState, useCallback, useMemo } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { 
  Share2, Check, Zap, Sparkles, PanelLeftClose, PanelRightClose,
  Menu, RotateCcw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import { toast } from "sonner";

import { ModelSearch } from "@/components/search/ModelSearch";
import { ViewerLeftPanel } from "@/components/viewer/ViewerLeftPanel";
import { ViewerGraphPanel } from "@/components/viewer/ViewerGraphPanel";
import { ViewerEQPanel } from "@/components/viewer/ViewerEQPanel";
import { useIsMobile } from "@/hooks/use-mobile";
import { useViewerStateV2 } from "@/hooks/useViewerStateV2";
import { addToRecentModels, type SearchableModel } from "@/hooks/useModelSearch";
import { cn } from "@/lib/utils";
import type { FrequencyPoint } from "@/types/audio";

// Generate mock frequency response for EQ processing
function generateMockCurve(offset = 0): FrequencyPoint[] {
  const points: FrequencyPoint[] = [];
  const numPoints = 200;
  const logMin = Math.log10(20);
  const logMax = Math.log10(20000);
  const logStep = (logMax - logMin) / (numPoints - 1);

  for (let i = 0; i < numPoints; i++) {
    const freq = Math.pow(10, logMin + i * logStep);
    let db = 0;

    if (freq < 50) db = -4 + (freq / 50) * 4;
    else if (freq < 200) db = 2 + Math.sin((freq - 50) / 50) * 2;
    else if (freq < 500) db = 0.5 - ((freq - 200) / 300) * 0.5;
    else if (freq < 2000) db = 0 + Math.sin(freq / 400) * 0.8;
    else if (freq < 4000) db = 2 + Math.sin((freq - 2000) / 500) * 2;
    else if (freq < 8000) db = 1 - ((freq - 4000) / 4000) * 2;
    else if (freq < 12000) db = -1 + Math.sin((freq - 8000) / 1000) * 1.5;
    else db = -2 - ((freq - 12000) / 8000) * 4;

    db += offset;
    points.push({ freq: Math.round(freq), db: Math.round(db * 10) / 10 });
  }

  return points;
}

export default function ModelViewer() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  
  // Panel visibility (UI only)
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);
  
  // Share state
  const [shareCopied, setShareCopied] = useState(false);
  
  // Get initial mode from URL
  const initialMode = searchParams.get("mode") === "pro" ? "pro" : "simple";
  const variantIndex = searchParams.get("variant") ? parseInt(searchParams.get("variant")!) : undefined;
  
  // Core viewer state
  const viewerState = useViewerStateV2({
    modelId: id,
    variantIndex,
    initialMode,
  });

  const {
    state,
    currentModel,
    comparisonModels,
    targetCurve,
    maxComparisons,
    canShowDelta,
    setMode,
    toggleMode,
    addComparison,
    removeComparison,
    setChannel,
    setSmoothing,
    setSmoothingPreset,
    setTargetId,
    setTargetVisible,
    setNormalize,
    setDeltaMode,
    setEQGoal,
    setEQResult,
    setEQConstraints,
    setPreventClipping,
    setShowEQPreview,
    onEQGenerated,
    resetEQ,
    resetView,
    generateShareUrl,
  } = viewerState;

  // Generate mock model curve for EQ processing
  const modelCurve = useMemo(() => {
    if (!currentModel) return null;
    return generateMockCurve(0);
  }, [currentModel]);

  // Handle model selection from search
  const handleModelSelect = useCallback((model: SearchableModel, variantIdx?: number) => {
    addToRecentModels(model);
    const params = new URLSearchParams();
    params.set("mode", state.mode);
    if (variantIdx !== undefined) params.set("variant", String(variantIdx));
    navigate(`/viewer/${model.id}?${params.toString()}`);
  }, [navigate, state.mode]);

  // Handle adding comparison
  const handleAddComparison = useCallback((model: SearchableModel, variantIdx?: number) => {
    addToRecentModels(model);
    addComparison({
      id: model.id,
      fullName: model.fullName,
      fileRef: variantIdx !== undefined ? model.fileRefs[variantIdx] : model.fileRefs[0],
    });
  }, [addComparison]);

  // Share handler
  const handleShare = useCallback(async () => {
    const url = generateShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      toast.success("Link copied to clipboard");
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  }, [generateShareUrl]);

  // Desktop layout
  if (!isMobile) {
    return (
      <div className="h-[calc(100vh-4rem)] flex flex-col">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 p-3 border-b border-border bg-background/80 backdrop-blur-sm">
          {/* Left: Panel toggle + Search */}
          <div className="flex items-center gap-3 flex-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLeftPanelOpen(!leftPanelOpen)}
              className="shrink-0"
            >
              <PanelLeftClose className={cn("h-5 w-5 transition-transform", !leftPanelOpen && "rotate-180")} />
            </Button>
            
            <ModelSearch
              placeholder="Search headphones..."
              className="max-w-xs"
              onSelect={handleModelSelect}
            />
          </div>

          {/* Center: Mode toggle */}
          <div className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-secondary/50">
            <Sparkles className={cn("h-4 w-4", state.mode === "simple" ? "text-primary" : "text-muted-foreground")} />
            <Label htmlFor="mode-toggle" className="text-sm font-medium cursor-pointer">
              {state.mode === "simple" ? "Simple" : "Pro"}
            </Label>
            <Switch
              id="mode-toggle"
              checked={state.mode === "pro"}
              onCheckedChange={(checked) => setMode(checked ? "pro" : "simple")}
            />
            <Zap className={cn("h-4 w-4", state.mode === "pro" ? "text-primary" : "text-muted-foreground")} />
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 flex-1 justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={resetView}
              className="text-muted-foreground"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleShare}
            >
              {shareCopied ? (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Copied!
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4 mr-2" />
                  Share
                </>
              )}
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setRightPanelOpen(!rightPanelOpen)}
              className="shrink-0"
            >
              <PanelRightClose className={cn("h-5 w-5 transition-transform", !rightPanelOpen && "rotate-180")} />
            </Button>
          </div>
        </div>

        {/* Main 3-panel layout */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Panel */}
          {leftPanelOpen && (
            <aside className="w-72 border-r border-border bg-card/30 overflow-y-auto shrink-0">
              <ViewerLeftPanel
                currentModel={currentModel}
                comparisonModels={comparisonModels}
                state={state}
                maxComparisons={maxComparisons}
                canShowDelta={canShowDelta}
                onAddComparison={handleAddComparison}
                onRemoveComparison={removeComparison}
                onChannelChange={setChannel}
                onSmoothingChange={setSmoothing}
                onSmoothingPresetChange={setSmoothingPreset}
                onTargetChange={setTargetId}
                onTargetVisibleChange={setTargetVisible}
                onNormalizeChange={setNormalize}
                onDeltaModeChange={setDeltaMode}
              />
            </aside>
          )}

          {/* Center Panel - Graph */}
          <main className="flex-1 p-4 overflow-hidden">
            <ViewerGraphPanel
              currentModel={currentModel}
              comparisonModels={comparisonModels}
              state={state}
              targetCurve={targetCurve}
            />
          </main>

          {/* Right Panel - EQ Assistant */}
          {rightPanelOpen && (
            <aside className="w-80 border-l border-border bg-card/30 overflow-y-auto shrink-0">
              <ViewerEQPanel
                currentModel={currentModel}
                state={state}
                targetCurve={targetCurve}
                modelCurve={modelCurve}
                onGoalChange={setEQGoal}
                onEQGenerated={onEQGenerated}
                onEQReset={resetEQ}
                onConstraintsChange={setEQConstraints}
                onPreventClippingChange={setPreventClipping}
                onShowPreviewChange={setShowEQPreview}
              />
            </aside>
          )}
        </div>
      </div>
    );
  }

  // Mobile layout
  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col">
      {/* Mobile Top Bar */}
      <div className="flex items-center justify-between gap-2 p-3 border-b border-border bg-background/80 backdrop-blur-sm">
        <Sheet open={mobileLeftOpen} onOpenChange={setMobileLeftOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 p-0">
            <ViewerLeftPanel
              currentModel={currentModel}
              comparisonModels={comparisonModels}
              state={state}
              maxComparisons={maxComparisons}
              canShowDelta={canShowDelta}
              onAddComparison={handleAddComparison}
              onRemoveComparison={removeComparison}
              onChannelChange={setChannel}
              onSmoothingChange={setSmoothing}
              onSmoothingPresetChange={setSmoothingPreset}
              onTargetChange={setTargetId}
              onTargetVisibleChange={setTargetVisible}
              onNormalizeChange={setNormalize}
              onDeltaModeChange={setDeltaMode}
            />
          </SheetContent>
        </Sheet>

        {/* Mode toggle */}
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/50">
          <Label htmlFor="mode-toggle-mobile" className="text-xs">
            {state.mode === "simple" ? "Simple" : "Pro"}
          </Label>
          <Switch
            id="mode-toggle-mobile"
            checked={state.mode === "pro"}
            onCheckedChange={(checked) => setMode(checked ? "pro" : "simple")}
            className="scale-75"
          />
        </div>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={handleShare}>
            {shareCopied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
          </Button>
          
          <Drawer open={mobileRightOpen} onOpenChange={setMobileRightOpen}>
            <DrawerTrigger asChild>
              <Button variant="default" size="sm">
                <Sparkles className="h-4 w-4 mr-1" />
                EQ
              </Button>
            </DrawerTrigger>
            <DrawerContent className="max-h-[85vh]">
              <div className="overflow-y-auto">
                <ViewerEQPanel
                  currentModel={currentModel}
                  state={state}
                  targetCurve={targetCurve}
                  modelCurve={modelCurve}
                  onGoalChange={setEQGoal}
                  onEQGenerated={onEQGenerated}
                  onEQReset={resetEQ}
                  onConstraintsChange={setEQConstraints}
                  onPreventClippingChange={setPreventClipping}
                  onShowPreviewChange={setShowEQPreview}
                />
              </div>
            </DrawerContent>
          </Drawer>
        </div>
      </div>

      {/* Mobile Graph */}
      <div className="flex-1 p-3">
        <ViewerGraphPanel
          currentModel={currentModel}
          comparisonModels={comparisonModels}
          state={state}
          targetCurve={targetCurve}
        />
      </div>
    </div>
  );
}
