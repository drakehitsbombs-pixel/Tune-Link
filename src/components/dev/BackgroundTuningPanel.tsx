import { useState, useEffect } from "react";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Settings2, X, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface BackgroundSettings {
  intensity: number;
  speed: number;
  noise: number;
  vignette: number;
}

const DEFAULT_SETTINGS: BackgroundSettings = {
  intensity: 50,
  speed: 50,
  noise: 30,
  vignette: 50,
};

const STORAGE_KEY = "tunelink-bg-settings";

export function BackgroundTuningPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState<BackgroundSettings>(DEFAULT_SETTINGS);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setSettings({ ...DEFAULT_SETTINGS, ...parsed });
      } catch {
        // Invalid JSON, use defaults
      }
    }
  }, []);

  // Apply settings to CSS variables and save to localStorage
  useEffect(() => {
    const root = document.documentElement;
    
    // Intensity controls gradient opacity (0.2 to 1.0)
    const intensityMultiplier = 0.2 + (settings.intensity / 100) * 0.8;
    root.style.setProperty("--bg-intensity", intensityMultiplier.toString());
    
    // Speed controls animation duration (20s to 120s, inverted so higher = faster)
    const speedDuration = 120 - (settings.speed / 100) * 100;
    root.style.setProperty("--bg-speed-1", `${speedDuration}s`);
    root.style.setProperty("--bg-speed-2", `${speedDuration * 1.4}s`);
    root.style.setProperty("--bg-speed-3", `${speedDuration * 1.8}s`);
    
    // Noise controls noise overlay opacity (0 to 0.08)
    const noiseOpacity = (settings.noise / 100) * 0.08;
    root.style.setProperty("--bg-noise", noiseOpacity.toString());
    
    // Vignette controls vignette strength (0 to 1)
    const vignetteStrength = settings.vignette / 100;
    root.style.setProperty("--bg-vignette", vignetteStrength.toString());

    // Save to localStorage
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  const updateSetting = (key: keyof BackgroundSettings, value: number) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  // Only show in development
  if (import.meta.env.PROD) {
    return null;
  }

  return (
    <>
      {/* Toggle Button */}
      <Button
        variant="outline"
        size="icon"
        className={cn(
          "fixed bottom-4 left-4 z-[100] h-10 w-10 rounded-full shadow-lg",
          "bg-card/95 backdrop-blur-sm border-border/50",
          "hover:bg-card hover:border-primary/50",
          isOpen && "bg-primary text-primary-foreground hover:bg-primary/90"
        )}
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="h-4 w-4" /> : <Settings2 className="h-4 w-4" />}
      </Button>

      {/* Panel */}
      {isOpen && (
        <div className="fixed bottom-16 left-4 z-[100] w-72 rounded-xl bg-card/95 backdrop-blur-md border border-border/50 shadow-xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Background Tuning</h3>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={resetSettings}
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Reset
            </Button>
          </div>

          <div className="space-y-4">
            {/* Intensity */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Intensity</span>
                <span className="text-foreground font-medium">{settings.intensity}%</span>
              </div>
              <Slider
                value={[settings.intensity]}
                onValueChange={([v]) => updateSetting("intensity", v)}
                min={0}
                max={100}
                step={1}
                className="w-full"
              />
            </div>

            {/* Speed */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Speed</span>
                <span className="text-foreground font-medium">{settings.speed}%</span>
              </div>
              <Slider
                value={[settings.speed]}
                onValueChange={([v]) => updateSetting("speed", v)}
                min={0}
                max={100}
                step={1}
                className="w-full"
              />
            </div>

            {/* Noise */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Noise</span>
                <span className="text-foreground font-medium">{settings.noise}%</span>
              </div>
              <Slider
                value={[settings.noise]}
                onValueChange={([v]) => updateSetting("noise", v)}
                min={0}
                max={100}
                step={1}
                className="w-full"
              />
            </div>

            {/* Vignette */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Vignette</span>
                <span className="text-foreground font-medium">{settings.vignette}%</span>
              </div>
              <Slider
                value={[settings.vignette]}
                onValueChange={([v]) => updateSetting("vignette", v)}
                min={0}
                max={100}
                step={1}
                className="w-full"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-border/50">
            <p className="text-[10px] text-muted-foreground">
              Dev-only panel. Settings persist in localStorage.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
