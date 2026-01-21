import { useState, useCallback, useEffect, useMemo } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { Menu, PanelLeftClose, PanelRightClose, Sparkles, Zap, Headphones, Ear, Share2, Check, Upload, MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import { 
  Tooltip, 
  TooltipContent, 
  TooltipProvider, 
  TooltipTrigger 
} from "@/components/ui/tooltip";
import { LeftSidebar } from "@/components/model-viewer/LeftSidebar";
import { GraphArea } from "@/components/model-viewer/GraphArea";
import { EQAssistantPanel } from "@/components/model-viewer/EQAssistantPanel";
import { FirstTimePrompt } from "@/components/model-viewer/FirstTimePrompt";
import { ModelNotFound } from "@/components/model-viewer/ModelNotFound";
import { UploadMeasurementModal } from "@/components/model-viewer/UploadMeasurementModal";
import { BasicEQMode } from "@/components/model-viewer/BasicEQMode";
import { RequestModelButton } from "@/components/model-viewer/RequestModelButton";
import { SaveTuneModal } from "@/components/tune/SaveTuneModal";
import { CommunityTunes } from "@/components/model-viewer/CommunityTunes";
import { ProGraphSettings } from "@/components/model-viewer/graph/ProGraphSettings";
import { useIsMobile } from "@/hooks/use-mobile";
import { ChannelMode, SmoothingPreset } from "@/hooks/useFrequencyGraph";
import { EQGoal, EQResult, EQConstraints } from "@/hooks/useEQGenerator";
import { useShareableState, ShareableState } from "@/hooks/useShareableState";
import { toast } from "sonner";
import modelsData from "@/data/models.json";
import targetsData from "@/data/targets.json";
import { HeadphoneModel, TargetsData } from "@/types/audio";

const models = modelsData as HeadphoneModel[];
const targets = targetsData as TargetsData;

export default function ModelViewer() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { parseUrlState, getComparisonModelsFromState, generateShareUrl, updateModeInUrl } = useShareableState();
  
  const isProMode = searchParams.get("mode") === "pro";
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [comparisonModels, setComparisonModels] = useState<HeadphoneModel[]>([]);
  const [selectedTarget, setSelectedTarget] = useState<string>("harman");
  const [showTarget, setShowTarget] = useState(true);
  const [channelMode, setChannelMode] = useState<ChannelMode>("avg");
  const [smoothing, setSmoothing] = useState(5);
  const [smoothingPreset, setSmoothingPreset] = useState<SmoothingPreset>("medium");
  const [shareLoading, setShareLoading] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [saveTuneModalOpen, setSaveTuneModalOpen] = useState(false);
  const [basicEQMode, setBasicEQMode] = useState(false);
  
  // Pro graph settings
  const [normalize, setNormalize] = useState<"off" | "1kHz" | "500Hz">("off");
  const [deltaMode, setDeltaMode] = useState(false);
  const [showChannelMismatch, setShowChannelMismatch] = useState(false);
  const [pinnedCurves, setPinnedCurves] = useState<Set<string>>(new Set());
  
  // EQ state for sharing
  const [currentGoal, setCurrentGoal] = useState<EQGoal | undefined>(undefined);
  const [currentResult, setCurrentResult] = useState<EQResult | null>(null);
  const [constraints, setConstraints] = useState<EQConstraints>({
    bandCount: 8,
    maxGain: 6,
    qMin: 0.5,
    qMax: 6,
  });
  const [urlStateRestored, setUrlStateRestored] = useState(false);

  // Check for uploaded measurements in localStorage and URL data param
  const [uploadedModels, setUploadedModels] = useState<HeadphoneModel[]>([]);
  
  useEffect(() => {
    const stored = localStorage.getItem("uploadedMeasurements");
    if (stored) {
      try {
        setUploadedModels(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse uploaded measurements");
      }
    }
  }, []);

  // Combine database models with uploaded models
  const allModels = useMemo(() => [...models, ...uploadedModels], [uploadedModels]);

  // Find current model (from database or uploads)
  const currentModel = useMemo(() => {
    // Check URL for embedded data first (shared uploads)
    const dataParam = searchParams.get("data");
    if (dataParam) {
      try {
        const decoded = JSON.parse(atob(decodeURIComponent(dataParam)));
        return decoded as HeadphoneModel;
      } catch (e) {
        console.error("Failed to parse shared data");
      }
    }
    
    return allModels.find(m => m.id === id) || null;
  }, [id, allModels, searchParams]);
  
  // Get the selected target curve
  const targetCurve = selectedTarget !== "off" ? targets[selectedTarget] : null;

  // Restore state from URL on mount
  useEffect(() => {
    if (urlStateRestored) return;
    
    const urlState = parseUrlState();
    if (urlState) {
      // Restore comparison models
      const restoredComparisons = getComparisonModelsFromState(urlState);
      if (restoredComparisons.length > 0) {
        setComparisonModels(restoredComparisons);
      }
      
      // Restore other settings
      if (urlState.channel) setChannelMode(urlState.channel);
      if (urlState.target) setSelectedTarget(urlState.target);
      if (urlState.showTarget !== undefined) setShowTarget(urlState.showTarget);
      if (urlState.smoothing !== undefined) {
        setSmoothing(urlState.smoothing);
        if (urlState.smoothing <= 3) setSmoothingPreset("low");
        else if (urlState.smoothing <= 6) setSmoothingPreset("medium");
        else setSmoothingPreset("high");
      }
      if (urlState.goal) setCurrentGoal(urlState.goal);
      if (urlState.constraints) setConstraints(urlState.constraints);
      if (urlState.filters) {
        setCurrentResult({
          filters: urlState.filters,
          summary: ["Restored from shared link"]
        });
      }
      
      toast.success("Settings restored from shared link");
    }
    
    setUrlStateRestored(true);
  }, [parseUrlState, getComparisonModelsFromState, urlStateRestored]);

  const toggleMode = () => {
    updateModeInUrl(isProMode ? "simple" : "pro");
  };

  const handleAddComparison = useCallback((model: HeadphoneModel) => {
    if (comparisonModels.length < 3 && !comparisonModels.find(m => m.id === model.id)) {
      setComparisonModels(prev => [...prev, model]);
    }
  }, [comparisonModels]);

  const handleRemoveComparison = useCallback((modelId: string) => {
    setComparisonModels(prev => prev.filter(m => m.id !== modelId));
  }, []);

  const handleSmoothingPresetChange = useCallback((preset: SmoothingPreset) => {
    setSmoothingPreset(preset);
    const presetValues = { low: 2, medium: 5, high: 8 };
    setSmoothing(presetValues[preset]);
  }, []);

  const handleSmoothingChange = useCallback((value: number) => {
    setSmoothing(value);
    if (value <= 3) setSmoothingPreset("low");
    else if (value <= 6) setSmoothingPreset("medium");
    else setSmoothingPreset("high");
  }, []);

  // Handle share button click
  const handleShare = useCallback(async () => {
    if (!id) return;
    
    setShareLoading(true);
    
    const state: ShareableState = {
      comparisonIds: comparisonModels.map(m => m.id),
      channel: channelMode,
      target: selectedTarget,
      showTarget,
      smoothing,
      mode: isProMode ? "pro" : "simple",
      goal: currentGoal,
      constraints,
      filters: currentResult?.filters
    };
    
    const shareUrl = generateShareUrl(id, state);
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      toast.success("Share link copied to clipboard!");
      setTimeout(() => setShareCopied(false), 2000);
    } catch (err) {
      toast.error("Failed to copy link");
    } finally {
      setShareLoading(false);
    }
  }, [
    id, comparisonModels, channelMode, selectedTarget, showTarget, 
    smoothing, isProMode, currentGoal, constraints, currentResult, 
    generateShareUrl
  ]);

  // Callbacks for EQ panel to update shared state
  const handleEQGenerated = useCallback((goal: EQGoal, result: EQResult, newConstraints: EQConstraints) => {
    setCurrentGoal(goal);
    setCurrentResult(result);
    setConstraints(newConstraints);
  }, []);

  const handleEQReset = useCallback(() => {
    setCurrentGoal(undefined);
    setCurrentResult(null);
  }, []);

  // Can show delta mode when exactly 2 models selected
  const canShowDelta = currentModel && comparisonModels.length === 1;
  
  // Handle pin curve
  const handlePinCurve = useCallback((id: string) => {
    setPinnedCurves(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const graphAreaProps = {
    currentModel,
    comparisonModels,
    target: targetCurve,
    channelMode,
    smoothing,
    showTarget,
    isProMode,
    normalize: isProMode ? normalize : "off" as const,
    deltaMode: isProMode && deltaMode && canShowDelta,
    showChannelMismatch: isProMode && showChannelMismatch && channelMode === "avg",
    pinnedCurves,
    onPinCurve: handlePinCurve
  };

  const sidebarProps = {
    isProMode,
    currentModel,
    comparisonModels,
    onAddComparison: handleAddComparison,
    onRemoveComparison: handleRemoveComparison,
    selectedTarget,
    onTargetChange: setSelectedTarget,
    showTarget,
    onShowTargetChange: setShowTarget,
    channelMode,
    onChannelModeChange: setChannelMode,
    smoothing,
    onSmoothingChange: handleSmoothingChange,
    smoothingPreset,
    onSmoothingPresetChange: handleSmoothingPresetChange
  };

  const eqPanelProps = {
    isProMode,
    currentModel,
    target: targetCurve,
    initialGoal: currentGoal,
    initialResult: currentResult,
    initialConstraints: constraints,
    onGenerated: handleEQGenerated,
    onReset: handleEQReset,
    onSaveTune: () => setSaveTuneModalOpen(true)
  };

  // Share button component
  const ShareButton = () => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            onClick={handleShare}
            disabled={shareLoading || !currentModel}
            className="gap-2"
          >
            {shareCopied ? (
              <Check className="w-4 h-4 text-green-500" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">Share</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">Copy shareable link with current settings</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  // Handle upload completion
  const handleUploadComplete = useCallback((model: HeadphoneModel, shareId: string) => {
    setUploadedModels(prev => [...prev, model]);
    setUploadModalOpen(false);
    navigate(`/model/${model.id}`);
  }, [navigate]);

  // Basic EQ mode (no curve)
  if (basicEQMode) {
    return <BasicEQMode onBack={() => setBasicEQMode(false)} />;
  }

  // Model not found - show options
  if (!currentModel && id) {
    return (
      <>
        <ModelNotFound 
          searchedId={id}
          onUploadClick={() => setUploadModalOpen(true)}
          onContinueWithoutCurve={() => setBasicEQMode(true)}
        />
        <UploadMeasurementModal 
          open={uploadModalOpen}
          onOpenChange={setUploadModalOpen}
          onUploadComplete={handleUploadComplete}
        />
      </>
    );
  }

  // No model selected at all
  if (!currentModel) {
    return (
      <ModelNotFound 
        searchedId="unknown"
        onUploadClick={() => setUploadModalOpen(true)}
        onContinueWithoutCurve={() => setBasicEQMode(true)}
      />
    );
  }

  // Mobile layout
  if (isMobile) {
    return (
      <>
        <FirstTimePrompt isProMode={isProMode} />
        <div className="flex flex-col min-h-[calc(100vh-60px)]">
        {/* Mobile Top Bar */}
        <div className="flex items-center justify-between p-3 border-b border-border bg-card/50">
          <Sheet open={mobileLeftOpen} onOpenChange={setMobileLeftOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="sm">
                <Menu className="w-4 h-4 mr-2" />
                Settings
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <LeftSidebar {...sidebarProps} />
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2">
            <ShareButton />
            <div className="flex items-center gap-1">
              <Sparkles className={`w-4 h-4 ${!isProMode ? "text-primary" : "text-muted-foreground"}`} />
              <Switch checked={isProMode} onCheckedChange={toggleMode} />
              <Zap className={`w-4 h-4 ${isProMode ? "text-primary" : "text-muted-foreground"}`} />
            </div>
          </div>
        </div>

        {/* Model Info */}
        <div className="p-3 border-b border-border bg-card/30">
          <div className="flex items-center gap-3">
            {currentModel.type === "IEM" ? (
              <Ear className="w-5 h-5 text-primary" />
            ) : (
              <Headphones className="w-5 h-5 text-primary" />
            )}
            <div>
              <h1 className="font-display font-semibold">{currentModel.brand} {currentModel.name}</h1>
              <div className="flex gap-1 mt-1">
                {currentModel.tags.slice(0, 3).map(tag => (
                  <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Graph Area */}
        <div className="flex-1 p-4">
          <GraphArea {...graphAreaProps} />
        </div>

        {/* EQ Panel Drawer */}
        <Drawer>
          <DrawerTrigger asChild>
            <Button className="mx-4 mb-4" size="lg">
              <Zap className="w-4 h-4 mr-2" />
              Open EQ Assistant
            </Button>
          </DrawerTrigger>
          <DrawerContent className="max-h-[85vh]">
            <EQAssistantPanel {...eqPanelProps} />
          </DrawerContent>
        </Drawer>
      </div>
      </>
    );
  }

  // Desktop layout
  return (
    <>
      <FirstTimePrompt isProMode={isProMode} />
      <div className="flex h-[calc(100vh-60px)]">
      {/* Left Sidebar */}
      {leftSidebarOpen && (
        <div className="w-64 border-r border-border bg-card/30 shrink-0">
          <div className="flex items-center justify-between p-3 border-b border-border">
            <span className="font-medium text-sm">Models & Settings</span>
            <Button 
              variant="ghost" 
              size="icon" 
              className="w-7 h-7"
              onClick={() => setLeftSidebarOpen(false)}
            >
              <PanelLeftClose className="w-4 h-4" />
            </Button>
          </div>
          <LeftSidebar {...sidebarProps} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <div className="flex items-center justify-between p-3 border-b border-border bg-card/30">
          <div className="flex items-center gap-3">
            {!leftSidebarOpen && (
              <Button 
                variant="ghost" 
                size="icon" 
                className="w-8 h-8"
                onClick={() => setLeftSidebarOpen(true)}
              >
                <Menu className="w-4 h-4" />
              </Button>
            )}
            <div className="flex items-center gap-3">
              {currentModel.type === "IEM" ? (
                <Ear className="w-5 h-5 text-primary" />
              ) : (
                <Headphones className="w-5 h-5 text-primary" />
              )}
              <div>
                <h1 className="font-display font-semibold text-lg">{currentModel.brand} {currentModel.name}</h1>
                <div className="flex gap-1 mt-0.5">
                  {currentModel.tags.slice(0, 3).map(tag => (
                    <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Upload & Request Buttons */}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={() => setUploadModalOpen(true)}>
                    <Upload className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">Upload a measurement</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <RequestModelButton variant="icon" />
            
            {/* Share Button */}
            <ShareButton />

            {/* Pro Graph Settings - only in Pro mode */}
            {isProMode && (
              <ProGraphSettings
                normalize={normalize}
                onNormalizeChange={setNormalize}
                deltaMode={deltaMode}
                onDeltaModeChange={setDeltaMode}
                showChannelMismatch={showChannelMismatch}
                onShowChannelMismatchChange={setShowChannelMismatch}
                canShowDelta={!!canShowDelta}
              />
            )}

            {/* Mode Toggle */}
            <div className="flex items-center gap-3 bg-secondary/50 rounded-full px-3 py-1.5">
              <Label 
                htmlFor="mode-toggle" 
                className={`text-xs cursor-pointer ${!isProMode ? "text-primary font-medium" : "text-muted-foreground"}`}
              >
                Simple
              </Label>
              <Switch 
                id="mode-toggle" 
                checked={isProMode} 
                onCheckedChange={toggleMode}
              />
              <Label 
                htmlFor="mode-toggle" 
                className={`text-xs cursor-pointer ${isProMode ? "text-primary font-medium" : "text-muted-foreground"}`}
              >
                Pro
              </Label>
            </div>

            {!rightPanelOpen && (
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setRightPanelOpen(true)}
              >
                <Zap className="w-4 h-4 mr-2" />
                EQ Assistant
              </Button>
            )}
          </div>
        </div>

        {/* Graph Area */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 p-4 overflow-auto">
            <GraphArea {...graphAreaProps} />
          </div>
          
          {/* Community Tunes Section */}
          {currentModel && !currentModel.id.startsWith("upload-") && (
            <CommunityTunes 
              modelId={currentModel.id} 
              modelName={`${currentModel.brand} ${currentModel.name}`} 
            />
          )}
        </div>
      </div>

      {/* Right Panel */}
      {rightPanelOpen && (
        <div className="w-72 border-l border-border bg-card/30 shrink-0">
          <div className="flex items-center justify-between p-3 border-b border-border">
            <span className="font-medium text-sm">EQ Assistant</span>
            <Button 
              variant="ghost" 
              size="icon" 
              className="w-7 h-7"
              onClick={() => setRightPanelOpen(false)}
            >
              <PanelRightClose className="w-4 h-4" />
            </Button>
          </div>
          <EQAssistantPanel {...eqPanelProps} />
        </div>
      )}
    </div>
    <UploadMeasurementModal 
      open={uploadModalOpen}
      onOpenChange={setUploadModalOpen}
      onUploadComplete={handleUploadComplete}
    />
    <SaveTuneModal
      open={saveTuneModalOpen}
      onOpenChange={setSaveTuneModalOpen}
      currentModel={currentModel}
      filters={currentResult?.filters || []}
      goal={currentGoal}
      targetId={selectedTarget !== "off" ? selectedTarget : undefined}
      mode={isProMode ? "pro" : "simple"}
      smoothing={smoothing}
      channel={channelMode}
      overlayModelIds={comparisonModels.map(m => m.id)}
    />
    </>
  );
}
