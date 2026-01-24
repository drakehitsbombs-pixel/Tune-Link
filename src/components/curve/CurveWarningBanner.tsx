import { AlertTriangle, RefreshCw, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

interface CurveWarningBannerProps {
  message: string;
  type?: "error" | "warning" | "info";
  onRetry?: () => void;
  onImport?: () => void;
  onDismiss?: () => void;
  dismissable?: boolean;
}

export function CurveWarningBanner({
  message,
  type = "warning",
  onRetry,
  onImport,
  onDismiss,
  dismissable = true,
}: CurveWarningBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const bgColor = {
    error: "bg-destructive/10 border-destructive/30",
    warning: "bg-warning/10 border-warning/30",
    info: "bg-primary/10 border-primary/30",
  }[type];

  const textColor = {
    error: "text-destructive",
    warning: "text-warning",
    info: "text-primary",
  }[type];

  const handleDismiss = () => {
    setDismissed(true);
    onDismiss?.();
  };

  return (
    <div
      className={`rounded-lg border px-4 py-3 flex items-start gap-3 ${bgColor} animate-fade-scale`}
    >
      <AlertTriangle className={`h-5 w-5 shrink-0 mt-0.5 ${textColor}`} />
      
      <div className="flex-1 min-w-0">
        <p className="text-sm text-foreground">{message}</p>
        
        <div className="flex items-center gap-2 mt-2">
          {onRetry && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="h-7 text-xs"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Retry
            </Button>
          )}
          
          {onImport && (
            <Button
              variant="outline"
              size="sm"
              onClick={onImport}
              className="h-7 text-xs"
            >
              <Upload className="h-3 w-3 mr-1" />
              Import Data
            </Button>
          )}
        </div>
      </div>

      {dismissable && (
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0"
          onClick={handleDismiss}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
