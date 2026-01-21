import { useState, useEffect } from "react";
import { X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "tunelink_first_time_dismissed";

interface FirstTimePromptProps {
  isProMode: boolean;
}

export function FirstTimePrompt({ isProMode }: FirstTimePromptProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if user has dismissed this before
    const dismissed = localStorage.getItem(STORAGE_KEY);
    if (!dismissed && !isProMode) {
      // Small delay for better UX
      const timer = setTimeout(() => setIsVisible(true), 500);
      return () => clearTimeout(timer);
    }
  }, [isProMode]);

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem(STORAGE_KEY, "true");
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300">
      <div className="bg-card border border-primary/30 rounded-xl px-4 py-3 shadow-lg shadow-primary/10 flex items-center gap-3 max-w-md">
        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">You're in Simple Mode</p>
          <p className="text-xs text-muted-foreground">
            Recommended for most users. Switch to Pro anytime for full control.
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="w-7 h-7 shrink-0 hover:bg-primary/10"
          onClick={handleDismiss}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
