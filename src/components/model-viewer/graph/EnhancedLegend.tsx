import { useState, useCallback, MouseEvent } from "react";
import { GripVertical, Pin, Eye, EyeOff } from "lucide-react";
import { CurveConfig } from "@/hooks/useFrequencyGraph";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface EnhancedLegendProps {
  curveConfigs: CurveConfig[];
  visibleCurves: Set<string>;
  pinnedCurves: Set<string>;
  soloedCurve: string | null;
  onToggleCurve: (id: string) => void;
  onSoloCurve: (id: string) => void;
  onPinCurve: (id: string) => void;
  onReorderCurves?: (fromIndex: number, toIndex: number) => void;
  isProMode: boolean;
}

export function EnhancedLegend({
  curveConfigs,
  visibleCurves,
  pinnedCurves,
  soloedCurve,
  onToggleCurve,
  onSoloCurve,
  onPinCurve,
  onReorderCurves,
  isProMode,
}: EnhancedLegendProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleClick = useCallback((e: MouseEvent, id: string) => {
    if (e.altKey && isProMode) {
      // Alt+click to solo
      onSoloCurve(id);
    } else {
      // Normal click to toggle visibility
      onToggleCurve(id);
    }
  }, [isProMode, onSoloCurve, onToggleCurve]);

  const handleDragStart = useCallback((e: React.DragEvent, index: number) => {
    if (!isProMode) return;
    e.dataTransfer.effectAllowed = "move";
    setDraggedIndex(index);
  }, [isProMode]);

  const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== index) {
      setDragOverIndex(index);
    }
  }, [draggedIndex]);

  const handleDragEnd = useCallback(() => {
    if (draggedIndex !== null && dragOverIndex !== null && onReorderCurves) {
      onReorderCurves(draggedIndex, dragOverIndex);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  }, [draggedIndex, dragOverIndex, onReorderCurves]);

  return (
    <TooltipProvider delayDuration={400}>
      <div className="flex flex-wrap gap-2 justify-center mt-3">
        {curveConfigs.map((config, index) => {
          const isVisible = soloedCurve ? soloedCurve === config.id : visibleCurves.has(config.id);
          const isPinned = pinnedCurves.has(config.id);
          const isSoloed = soloedCurve === config.id;
          const isDragging = draggedIndex === index;
          const isDragOver = dragOverIndex === index;

          return (
            <Tooltip key={config.id}>
              <TooltipTrigger asChild>
                <div
                  draggable={isProMode}
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragEnd={handleDragEnd}
                  className={`
                    flex items-center gap-1.5 px-2 py-1.5 rounded-full text-xs font-medium
                    transition-all duration-200 border cursor-pointer select-none
                    ${isDragging ? "opacity-50" : ""}
                    ${isDragOver ? "border-primary ring-1 ring-primary" : ""}
                    ${isSoloed 
                      ? "bg-primary/20 border-primary/50 ring-1 ring-primary/30" 
                      : isVisible
                        ? "bg-card border-border hover:border-primary/50"
                        : "bg-muted/30 border-transparent opacity-50 hover:opacity-75"
                    }
                  `}
                  onClick={(e) => handleClick(e, config.id)}
                >
                  {/* Drag handle - Pro mode only */}
                  {isProMode && (
                    <GripVertical className="w-3 h-3 text-muted-foreground/50 cursor-grab active:cursor-grabbing" />
                  )}
                  
                  {/* Color indicator */}
                  <div
                    className="w-4 h-0.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: config.color,
                      opacity: isVisible ? 1 : 0.4,
                    }}
                  />
                  
                  {/* Name */}
                  <span className="truncate max-w-[80px]">{config.name}</span>
                  
                  {/* Target indicator */}
                  {config.isTarget && (
                    <span className="text-muted-foreground text-[10px]">(ref)</span>
                  )}
                  
                  {/* Pin indicator - Pro mode only */}
                  {isProMode && isPinned && (
                    <Pin className="w-2.5 h-2.5 text-primary fill-primary" />
                  )}
                  
                  {/* Visibility icon for hidden curves */}
                  {!isVisible && !isSoloed && (
                    <EyeOff className="w-3 h-3 text-muted-foreground" />
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                <div className="space-y-1">
                  <p>Click to {isVisible ? "hide" : "show"}</p>
                  {isProMode && (
                    <>
                      <p className="text-muted-foreground">Alt+Click to solo</p>
                      <p className="text-muted-foreground">Drag to reorder</p>
                    </>
                  )}
                </div>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
