import { useState, useCallback } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Menu, PanelLeftClose, PanelRightClose, Sparkles, Zap, Headphones, Ear } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import { LeftSidebar } from "@/components/model-viewer/LeftSidebar";
import { GraphArea } from "@/components/model-viewer/GraphArea";
import { EQAssistantPanel } from "@/components/model-viewer/EQAssistantPanel";
import { useIsMobile } from "@/hooks/use-mobile";
import { ChannelMode, SmoothingPreset } from "@/hooks/useFrequencyGraph";
import modelsData from "@/data/models.json";
import targetsData from "@/data/targets.json";
import { HeadphoneModel, TargetsData } from "@/types/audio";

const models = modelsData as HeadphoneModel[];
const targets = targetsData as TargetsData;

export default function ModelViewer() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const isMobile = useIsMobile();
  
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

  // Find current model
  const currentModel = models.find(m => m.id === id) || null;
  
  // Get the selected target curve
  const targetCurve = selectedTarget !== "off" ? targets[selectedTarget] : null;

  const toggleMode = () => {
    setSearchParams({ mode: isProMode ? "simple" : "pro" });
  };

  const handleAddComparison = useCallback((model: HeadphoneModel) => {
    if (comparisonModels.length < 3 && !comparisonModels.find(m => m.id === model.id)) {
      setComparisonModels(prev => [...prev, model]);
    }
  }, [comparisonModels]);

  const handleRemoveComparison = useCallback((modelId: string) => {
    setComparisonModels(prev => prev.filter(m => m.id !== modelId));
  }, []);

  // Handle smoothing preset change (simple mode)
  const handleSmoothingPresetChange = useCallback((preset: SmoothingPreset) => {
    setSmoothingPreset(preset);
    const presetValues = { low: 2, medium: 5, high: 8 };
    setSmoothing(presetValues[preset]);
  }, []);

  // Handle numeric smoothing change (pro mode)
  const handleSmoothingChange = useCallback((value: number) => {
    setSmoothing(value);
    // Update preset based on value
    if (value <= 3) setSmoothingPreset("low");
    else if (value <= 6) setSmoothingPreset("medium");
    else setSmoothingPreset("high");
  }, []);

  const graphAreaProps = {
    currentModel,
    comparisonModels,
    target: targetCurve,
    channelMode,
    smoothing,
    showTarget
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

  // Mobile layout
  if (isMobile) {
    return (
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
            <Sparkles className={`w-4 h-4 ${!isProMode ? "text-primary" : "text-muted-foreground"}`} />
            <Switch checked={isProMode} onCheckedChange={toggleMode} />
            <Zap className={`w-4 h-4 ${isProMode ? "text-primary" : "text-muted-foreground"}`} />
          </div>
        </div>

        {/* Model Info */}
        {currentModel && (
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
        )}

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
            <EQAssistantPanel isProMode={isProMode} currentModel={currentModel} target={targetCurve} />
          </DrawerContent>
        </Drawer>
      </div>
    );
  }

  // Desktop layout
  return (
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
            {currentModel ? (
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
            ) : (
              <span className="text-sm text-muted-foreground">
                Model not found: {id}
              </span>
            )}
          </div>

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

        {/* Graph Area */}
        <div className="flex-1 p-4 overflow-auto">
          <GraphArea {...graphAreaProps} />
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
          <EQAssistantPanel isProMode={isProMode} currentModel={currentModel} target={targetCurve} />
        </div>
      )}
    </div>
  );
}
