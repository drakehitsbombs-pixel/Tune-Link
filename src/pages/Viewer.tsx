import { useState, useCallback, useMemo, useEffect } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { 
  Share2, Check, Zap, Sparkles, ChevronRight, ChevronLeft,
  Menu, RotateCcw, Download, Settings2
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
import { EQFilter, FilterType } from "@/hooks/useEQGenerator";
import { logger } from "@/lib/logger";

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

// Parse EQ preset from URL
function parseEQPresetFromURL(presetParam: string | null): { filters: EQFilter[]; preamp: number; name: string } | null {
  if (!presetParam) return null;
  
  try {
    const decoded = decodeURIComponent(presetParam);
    const data = JSON.parse(decoded);
    
    if (!data.filters || !Array.isArray(data.filters)) return null;
    
    const filters: EQFilter[] = data.filters
      .map((f: Record<string, unknown>, i: number) => {
        const type = f.type as string;
        if (!["lowShelf", "highShelf", "peaking", "notch"].includes(type)) {
          return null;
        }
        return {
          id: i + 1,
          type: type as FilterType,
          freq: Math.round(Math.max(20, Math.min(20000, Number(f.freq) || 1000))),
          gain: Math.round((Number(f.gain) || 0) * 10) / 10,
          q: Math.round(Math.max(0.5, Math.min(10, Number(f.q) || 1)) * 10) / 10,
        };
      })
      .filter((f: EQFilter | null): f is EQFilter => f !== null);
    
    return {
      filters,
      preamp: Number(data.preamp) || 0,
      name: String(data.name || "AI Preset"),
    };
  } catch (e) {
    logger.error("Failed to parse EQ preset from URL", e);
    return null;
  }
}

export default function ModelViewer() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  
  // Panel visibility
  const [rightDrawerOpen, setRightDrawerOpen] = useState(true);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [mobileEQOpen, setMobileEQOpen] = useState(false);
  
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
    setPreamp,
    setPreventClipping,
    setShowEQPreview,
    onEQGenerated,
    resetEQ,
    resetView,
    generateShareUrl,
  } = viewerState;

  // Apply EQ preset from URL on mount
  useEffect(() => {
    const presetParam = searchParams.get("eqpreset");
    if (presetParam) {
      const preset = parseEQPresetFromURL(presetParam);
      if (preset && preset.filters.length > 0) {
        // Apply the preset
        setEQResult({
          filters: preset.filters,
          summary: [`Applied "${preset.name}" from TuneBot`],
        });
        setPreamp(preset.preamp);
        
        toast.success(`Applied EQ preset: ${preset.name}`, {
          description: `${preset.filters.length} filters loaded`,
        });
        
        // Remove the preset from URL to keep it clean
        const newParams = new URLSearchParams(searchParams);
        newParams.delete("eqpreset");
        setSearchParams(newParams, { replace: true });
      }
    }
  }, []); // Only run once on mount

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

  const isSimple = state.mode === "simple";

  // Desktop layout
  if (!isMobile) {
    return (
      <div className="h-[calc(100vh-4rem)] flex flex-col bg-background">
        {/* Minimal Top Bar */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-border/50">
          {/* Left: Search */}
          <div className="flex items-center gap-4 flex-1">
            <ModelSearch
              placeholder="Search headphones..."
              className="w-72"
              onSelect={handleModelSelect}
            />
            {currentModel && (
              <div className="text-sm">
                <span className="text-foreground font-medium">{currentModel.fullName}</span>
              </div>
            )}
          </div>

          {/* Center: Mode Toggle */}
          <div className="flex items-center gap-3 px-4 py-2 rounded-full bg-secondary/30">
            <button
              onClick={() => setMode("simple")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium transition-all",
                isSimple ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Simple
            </button>
            <button
              onClick={() => setMode("pro")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium transition-all",
                !isSimple ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Zap className="w-3.5 h-3.5" />
              Pro
            </button>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 flex-1 justify-end">
            <Button variant="ghost" size="sm" onClick={resetView} className="text-muted-foreground">
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleShare}>
              {shareCopied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setRightDrawerOpen(!rightDrawerOpen)}
              className={cn(!rightDrawerOpen && "text-primary")}
            >
              {rightDrawerOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Graph - Centered and Large */}
          <main className={cn(
            "flex-1 flex items-center justify-center p-6 transition-all duration-300",
            rightDrawerOpen ? "pr-0" : ""
          )}>
            <div className="w-full max-w-5xl h-full">
              <ViewerGraphPanel
                currentModel={currentModel}
                comparisonModels={comparisonModels}
                state={state}
                targetCurve={targetCurve}
              />
            </div>
          </main>

          {/* Right Drawer Panel */}
          <aside className={cn(
            "shrink-0 border-l border-border/50 bg-card/20 overflow-hidden transition-all duration-300",
            rightDrawerOpen ? "w-80" : "w-0"
          )}>
            {rightDrawerOpen && (
              <div className="h-full overflow-y-auto">
                {/* Simple Mode: Streamlined Controls */}
                {isSimple ? (
                  <div className="p-6 space-y-8">
                    {/* Model Info */}
                    <section>
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider mb-3 block">
                        Model
                      </Label>
                      {currentModel ? (
                        <p className="font-medium">{currentModel.fullName}</p>
                      ) : (
                        <p className="text-muted-foreground text-sm">Select a headphone</p>
                      )}
                    </section>

                    {/* Target Selection */}
                    <section>
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider mb-3 block">
                        Target Curve
                      </Label>
                      <div className="flex flex-wrap gap-2">
                        {["off", "harman", "neutral"].map((target) => (
                          <button
                            key={target}
                            onClick={() => setTargetId(target)}
                            className={cn(
                              "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                              state.targetId === target 
                                ? "bg-primary text-primary-foreground" 
                                : "bg-secondary/50 text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {target === "off" ? "None" : target.charAt(0).toUpperCase() + target.slice(1)}
                          </button>
                        ))}
                      </div>
                    </section>

                    {/* EQ Section */}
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
                ) : (
                  /* Pro Mode: Full Controls */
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
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    );
  }

  // Mobile layout
  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col">
      {/* Mobile Top Bar */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border/50">
        <Sheet open={mobileSettingsOpen} onOpenChange={setMobileSettingsOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Settings2 className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 p-0 bg-card">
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
        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-secondary/30">
          <button
            onClick={() => setMode("simple")}
            className={cn(
              "px-2 py-0.5 rounded-full text-xs font-medium",
              isSimple ? "bg-card text-foreground" : "text-muted-foreground"
            )}
          >
            Simple
          </button>
          <button
            onClick={() => setMode("pro")}
            className={cn(
              "px-2 py-0.5 rounded-full text-xs font-medium",
              !isSimple ? "bg-card text-foreground" : "text-muted-foreground"
            )}
          >
            Pro
          </button>
        </div>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={handleShare}>
            {shareCopied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
          </Button>
          
          <Drawer open={mobileEQOpen} onOpenChange={setMobileEQOpen}>
            <DrawerTrigger asChild>
              <Button variant="default" size="sm">
                <Sparkles className="h-4 w-4 mr-1" />
                EQ
              </Button>
            </DrawerTrigger>
            <DrawerContent className="max-h-[85vh] bg-card">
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
      <div className="flex-1 p-4">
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
