import { useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Menu, PanelLeftClose, PanelRightClose, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import { LeftSidebar } from "@/components/model-viewer/LeftSidebar";
import { GraphArea } from "@/components/model-viewer/GraphArea";
import { EQAssistantPanel } from "@/components/model-viewer/EQAssistantPanel";
import { useIsMobile } from "@/hooks/use-mobile";

export default function ModelViewer() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const isMobile = useIsMobile();
  
  const isProMode = searchParams.get("mode") === "pro";
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [mobileLeftOpen, setMobileLeftOpen] = useState(false);
  const [mobileRightOpen, setMobileRightOpen] = useState(false);

  const toggleMode = () => {
    setSearchParams({ mode: isProMode ? "simple" : "pro" });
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
              <LeftSidebar isProMode={isProMode} />
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2">
            <Sparkles className={`w-4 h-4 ${!isProMode ? "text-primary" : "text-muted-foreground"}`} />
            <Switch checked={isProMode} onCheckedChange={toggleMode} />
            <Zap className={`w-4 h-4 ${isProMode ? "text-primary" : "text-muted-foreground"}`} />
          </div>
        </div>

        {/* Graph Area */}
        <div className="flex-1 p-4">
          <GraphArea />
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
            <EQAssistantPanel isProMode={isProMode} />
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
          <LeftSidebar isProMode={isProMode} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <div className="flex items-center justify-between p-3 border-b border-border bg-card/30">
          <div className="flex items-center gap-2">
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
            <span className="text-sm text-muted-foreground">
              Model: <span className="text-foreground font-medium">{id || "demo"}</span>
            </span>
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
          <GraphArea />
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
          <EQAssistantPanel isProMode={isProMode} />
        </div>
      )}
    </div>
  );
}
