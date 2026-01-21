import { useState } from "react";
import { Crosshair, ZoomIn, ZoomOut, RotateCcw, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface ZoomRange {
  min: number;
  max: number;
  label: string;
}

export const ZOOM_PRESETS: Record<string, ZoomRange> = {
  full: { min: 20, max: 20000, label: "Full Range" },
  bass: { min: 20, max: 300, label: "Bass (20-300Hz)" },
  mids: { min: 200, max: 4000, label: "Mids (200-4kHz)" },
  treble: { min: 2000, max: 20000, label: "Treble (2k-20kHz)" },
  subBass: { min: 20, max: 80, label: "Sub Bass (20-80Hz)" },
  presence: { min: 2000, max: 6000, label: "Presence (2k-6kHz)" },
};

interface GraphControlsProps {
  isProMode: boolean;
  inspectMode: boolean;
  onInspectModeChange: (enabled: boolean) => void;
  showRegionLabels: boolean;
  onShowRegionLabelsChange: (show: boolean) => void;
  currentZoom: ZoomRange;
  onZoomChange: (zoom: ZoomRange) => void;
  onResetZoom: () => void;
  hasCustomZoom: boolean;
}

export function GraphControls({
  isProMode,
  inspectMode,
  onInspectModeChange,
  showRegionLabels,
  onShowRegionLabelsChange,
  currentZoom,
  onZoomChange,
  onResetZoom,
  hasCustomZoom,
}: GraphControlsProps) {
  return (
    <div className="flex items-center gap-1">
      <TooltipProvider delayDuration={300}>
        {/* Inspect Mode Toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Toggle
              pressed={inspectMode}
              onPressedChange={onInspectModeChange}
              size="sm"
              className="h-8 w-8 p-0 data-[state=on]:bg-primary/20 data-[state=on]:text-primary"
            >
              <Crosshair className="h-4 w-4" />
            </Toggle>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p className="text-xs">Inspect Mode - Click to pin markers</p>
          </TooltipContent>
        </Tooltip>

        {/* Region Labels Toggle - Pro Mode Only */}
        {isProMode && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Toggle
                pressed={showRegionLabels}
                onPressedChange={onShowRegionLabelsChange}
                size="sm"
                className="h-8 w-8 p-0 data-[state=on]:bg-primary/20 data-[state=on]:text-primary"
              >
                {showRegionLabels ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
              </Toggle>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p className="text-xs">Toggle frequency region labels</p>
            </TooltipContent>
          </Tooltip>
        )}

        {/* Zoom Controls */}
        <div className="flex items-center gap-0.5 ml-1">
          {isProMode ? (
            // Pro mode: dropdown with all presets
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 px-2 text-xs gap-1">
                  <ZoomIn className="h-3 w-3" />
                  {currentZoom.label === "Full Range" ? "Zoom" : currentZoom.label.split(" ")[0]}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[160px]">
                {Object.entries(ZOOM_PRESETS).map(([key, preset]) => (
                  <DropdownMenuItem
                    key={key}
                    onClick={() => onZoomChange(preset)}
                    className={currentZoom.label === preset.label ? "bg-primary/10" : ""}
                  >
                    {preset.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            // Simple mode: just quick buttons
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-2 text-xs"
                    onClick={() => onZoomChange(ZOOM_PRESETS.bass)}
                  >
                    Bass
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p className="text-xs">Zoom to bass region (20-300Hz)</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-2 text-xs"
                    onClick={() => onZoomChange(ZOOM_PRESETS.mids)}
                  >
                    Mids
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p className="text-xs">Zoom to mids region (200-4kHz)</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 px-2 text-xs"
                    onClick={() => onZoomChange(ZOOM_PRESETS.treble)}
                  >
                    Treble
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p className="text-xs">Zoom to treble region (2k-20kHz)</p>
                </TooltipContent>
              </Tooltip>
            </>
          )}

          {/* Reset Zoom */}
          {hasCustomZoom && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={onResetZoom}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p className="text-xs">Reset to full range</p>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </TooltipProvider>
    </div>
  );
}
