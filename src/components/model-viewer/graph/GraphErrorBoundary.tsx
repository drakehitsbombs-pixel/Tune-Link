import { Component, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class GraphErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Graph error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-full flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-destructive" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Graph Rendering Error</h3>
            <p className="text-sm text-muted-foreground mb-4">
              There was a problem displaying the frequency response graph. 
              This may be due to invalid curve data.
            </p>
            <Button onClick={this.handleReset} variant="outline" size="sm">
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Warning banner for curve data issues
 */
export function CurveDataWarning({ 
  message, 
  onDismiss 
}: { 
  message: string;
  onDismiss?: () => void;
}) {
  return (
    <div className="absolute top-2 left-2 right-2 z-10 animate-in slide-in-from-top-2 duration-200">
      <div className="flex items-center gap-2 px-3 py-2 bg-warning/10 border border-warning/20 rounded-lg text-sm">
        <AlertTriangle className="w-4 h-4 text-warning shrink-0" />
        <span className="text-warning-foreground flex-1">{message}</span>
        {onDismiss && (
          <button 
            onClick={onDismiss}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Overlay limit warning message
 */
export function OverlayLimitWarning({
  current,
  max,
  mode,
}: {
  current: number;
  max: number;
  mode: "simple" | "pro";
}) {
  if (current < max) return null;

  return (
    <div className="text-xs text-warning flex items-center gap-1.5 mt-2 px-2">
      <AlertTriangle className="w-3 h-3" />
      <span>
        Maximum {max} overlays in {mode === "simple" ? "Simple" : "Pro"} mode
        {mode === "simple" && " (switch to Pro for 6)"}
      </span>
    </div>
  );
}
