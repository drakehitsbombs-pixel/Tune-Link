import { useMemo, useCallback, useState, useEffect, useRef } from "react";
import { FrequencyPoint, HeadphoneModel, TargetCurve } from "@/types/audio";
import { NormalizeOption } from "@/components/model-viewer/graph/ProGraphSettings";
import { 
  smoothCurve, 
  getCurveData, 
  normalizeCurve, 
  calculateDelta,
  downsampleCurve,
  validateCurveData,
  ChannelMode 
} from "@/lib/curveProcessing";
import { useDebouncedValue } from "@/hooks/useDebounce";

export type { ChannelMode };
export type SmoothingPreset = "low" | "medium" | "high";

interface GraphDataPoint {
  freq: number;
  logFreq: number;
  [key: string]: number;
}

interface CurveConfig {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  isTarget?: boolean;
  isDashed?: boolean;
  isGhost?: boolean;
  isDelta?: boolean;
}

interface UseFrequencyGraphOptions {
  currentModel: HeadphoneModel | null;
  comparisonModels: HeadphoneModel[];
  target: TargetCurve | null;
  channelMode: ChannelMode;
  smoothing: number;
  showTarget: boolean;
  normalize?: NormalizeOption;
  deltaMode?: boolean;
  showChannelMismatch?: boolean;
  zoomRange?: { min: number; max: number };
}

interface CurveValidationResult {
  hasWarnings: boolean;
  warnings: string[];
}

// Curve colors for models
const CURVE_COLORS = [
  "hsl(30, 90%, 55%)",
  "hsl(200, 80%, 60%)",
  "hsl(150, 70%, 50%)",
  "hsl(280, 70%, 60%)",
  "hsl(340, 75%, 55%)",
  "hsl(45, 85%, 55%)",
];

const TARGET_COLOR = "hsl(0, 0%, 60%)";
const DELTA_COLOR = "hsl(0, 70%, 55%)";

// Target points for downsampling based on zoom level
const FULL_ZOOM_TARGET_POINTS = 200;
const ZOOMED_TARGET_POINTS = 400;

export function useFrequencyGraph({
  currentModel,
  comparisonModels,
  target,
  channelMode,
  smoothing,
  showTarget,
  normalize = "off",
  deltaMode = false,
  showChannelMismatch = false,
  zoomRange,
}: UseFrequencyGraphOptions) {
  // Debounce smoothing to prevent excessive re-renders during slider drag
  const debouncedSmoothing = useDebouncedValue(smoothing, 50);
  
  // Track curve validation warnings
  const [validationResult, setValidationResult] = useState<CurveValidationResult>({
    hasWarnings: false,
    warnings: [],
  });

  // Get normalization frequency
  const normalizeFreq = useMemo(() => {
    if (normalize === "1kHz") return 1000;
    if (normalize === "500Hz") return 500;
    return null;
  }, [normalize]);

  // Check if delta mode can be enabled
  const canShowDelta = currentModel && comparisonModels.length === 1;

  // Determine if zoomed in (for downsampling decision)
  const isZoomedOut = useMemo(() => {
    if (!zoomRange) return true;
    return zoomRange.min <= 20 && zoomRange.max >= 20000;
  }, [zoomRange]);

  // Memoized curve processor with caching
  const processCurve = useCallback(
    (points: FrequencyPoint[], skipSmoothing = false): FrequencyPoint[] => {
      const validation = validateCurveData(points);
      if (!validation.isValid) {
        return [];
      }

      let processed = validation.data;
      
      // Apply smoothing
      if (!skipSmoothing) {
        processed = smoothCurve(processed, debouncedSmoothing);
      }
      
      // Apply normalization
      if (normalizeFreq) {
        processed = normalizeCurve(processed, normalizeFreq);
      }
      
      // Downsample for performance when zoomed out
      const targetPoints = isZoomedOut ? FULL_ZOOM_TARGET_POINTS : ZOOMED_TARGET_POINTS;
      processed = downsampleCurve(processed, targetPoints);
      
      return processed;
    },
    [debouncedSmoothing, normalizeFreq, isZoomedOut]
  );

  // Memoized average curve for current model
  const currentModelAvgCurve = useMemo(() => {
    if (!currentModel) return null;
    return processCurve(getCurveData(currentModel, channelMode));
  }, [currentModel, channelMode, processCurve]);

  // Memoized L/R ghost curves for current model
  const currentModelGhostCurves = useMemo(() => {
    if (!currentModel || !showChannelMismatch || channelMode !== "avg") return null;
    return {
      left: processCurve(currentModel.curves.left),
      right: processCurve(currentModel.curves.right),
    };
  }, [currentModel, showChannelMismatch, channelMode, processCurve]);

  // Memoized comparison curves
  const comparisonCurves = useMemo(() => {
    return comparisonModels.map((model) => ({
      id: model.id,
      curve: processCurve(getCurveData(model, channelMode)),
      ghostCurves: showChannelMismatch && channelMode === "avg"
        ? {
            left: processCurve(model.curves.left),
            right: processCurve(model.curves.right),
          }
        : null,
    }));
  }, [comparisonModels, channelMode, showChannelMismatch, processCurve]);

  // Generate curve configurations
  const curveConfigs = useMemo((): CurveConfig[] => {
    const configs: CurveConfig[] = [];
    const warnings: string[] = [];

    // Delta mode
    if (deltaMode && canShowDelta) {
      configs.push({
        id: "delta",
        name: `${currentModel!.name} − ${comparisonModels[0].name}`,
        color: DELTA_COLOR,
        visible: true,
        isDelta: true,
      });
      return configs;
    }

    // Ghost L/R curves for current model
    if (showChannelMismatch && currentModel && channelMode === "avg") {
      configs.push({
        id: `${currentModel.id}-left-ghost`,
        name: `${currentModel.name} L`,
        color: CURVE_COLORS[0],
        visible: true,
        isGhost: true,
      });
      configs.push({
        id: `${currentModel.id}-right-ghost`,
        name: `${currentModel.name} R`,
        color: CURVE_COLORS[0],
        visible: true,
        isGhost: true,
      });
    }

    if (currentModel) {
      const validation = validateCurveData(getCurveData(currentModel, channelMode));
      if (!validation.isValid) {
        warnings.push(`${currentModel.name}: ${validation.error}`);
      }
      configs.push({
        id: currentModel.id,
        name: `${currentModel.brand} ${currentModel.name}`,
        color: CURVE_COLORS[0],
        visible: true,
      });
    }

    comparisonModels.forEach((model, index) => {
      if (showChannelMismatch && channelMode === "avg") {
        configs.push({
          id: `${model.id}-left-ghost`,
          name: `${model.name} L`,
          color: CURVE_COLORS[(index + 1) % CURVE_COLORS.length],
          visible: true,
          isGhost: true,
        });
        configs.push({
          id: `${model.id}-right-ghost`,
          name: `${model.name} R`,
          color: CURVE_COLORS[(index + 1) % CURVE_COLORS.length],
          visible: true,
          isGhost: true,
        });
      }

      const validation = validateCurveData(getCurveData(model, channelMode));
      if (!validation.isValid) {
        warnings.push(`${model.name}: ${validation.error}`);
      }

      configs.push({
        id: model.id,
        name: `${model.brand} ${model.name}`,
        color: CURVE_COLORS[(index + 1) % CURVE_COLORS.length],
        visible: true,
      });
    });

    if (target && showTarget) {
      const validation = validateCurveData(target.curve);
      if (!validation.isValid) {
        warnings.push(`Target ${target.name}: ${validation.error}`);
      }
      configs.push({
        id: `target-${target.id}`,
        name: target.name,
        color: TARGET_COLOR,
        visible: true,
        isTarget: true,
        isDashed: true,
      });
    }

    // Update validation state if warnings changed
    if (warnings.length !== validationResult.warnings.length) {
      setValidationResult({
        hasWarnings: warnings.length > 0,
        warnings,
      });
    }

    return configs;
  }, [
    currentModel,
    comparisonModels,
    target,
    showTarget,
    deltaMode,
    canShowDelta,
    showChannelMismatch,
    channelMode,
    validationResult.warnings.length,
  ]);

  // Generate graph data - heavily memoized
  const graphData = useMemo((): GraphDataPoint[] => {
    if (!currentModel || !currentModelAvgCurve || currentModelAvgCurve.length === 0) {
      return [];
    }

    // Delta mode
    if (deltaMode && canShowDelta && comparisonCurves[0]?.curve) {
      const deltaCurve = calculateDelta(currentModelAvgCurve, comparisonCurves[0].curve);
      return currentModelAvgCurve.map((point, i) => ({
        freq: point.freq,
        logFreq: Math.log10(point.freq),
        delta: deltaCurve[i]?.db ?? 0,
      }));
    }

    return currentModelAvgCurve.map((point, i) => {
      const dataPoint: GraphDataPoint = {
        freq: point.freq,
        logFreq: Math.log10(point.freq),
      };

      // Ghost L/R curves for current model
      if (currentModelGhostCurves) {
        dataPoint[`${currentModel.id}-left-ghost`] = currentModelGhostCurves.left[i]?.db ?? 0;
        dataPoint[`${currentModel.id}-right-ghost`] = currentModelGhostCurves.right[i]?.db ?? 0;
      }

      // Current model data
      dataPoint[currentModel.id] = point.db;

      // Comparison models data
      comparisonCurves.forEach((comp) => {
        if (comp.ghostCurves) {
          dataPoint[`${comp.id}-left-ghost`] = comp.ghostCurves.left[i]?.db ?? 0;
          dataPoint[`${comp.id}-right-ghost`] = comp.ghostCurves.right[i]?.db ?? 0;
        }
        dataPoint[comp.id] = comp.curve[i]?.db ?? 0;
      });

      // Target data
      if (target && showTarget) {
        let targetData = target.curve;
        if (normalizeFreq) {
          targetData = normalizeCurve(targetData, normalizeFreq);
        }
        targetData = downsampleCurve(targetData, isZoomedOut ? FULL_ZOOM_TARGET_POINTS : ZOOMED_TARGET_POINTS);
        dataPoint[`target-${target.id}`] = targetData[i]?.db ?? 0;
      }

      return dataPoint;
    });
  }, [
    currentModel,
    currentModelAvgCurve,
    currentModelGhostCurves,
    comparisonCurves,
    target,
    showTarget,
    normalizeFreq,
    deltaMode,
    canShowDelta,
    isZoomedOut,
  ]);

  // Get min/max dB for Y-axis domain
  const yDomain = useMemo((): [number, number] => {
    if (graphData.length === 0) return [-15, 15];

    let minDb = Infinity;
    let maxDb = -Infinity;

    graphData.forEach((point) => {
      Object.keys(point).forEach((key) => {
        if (key !== "freq" && key !== "logFreq") {
          const value = point[key];
          if (isFinite(value)) {
            minDb = Math.min(minDb, value);
            maxDb = Math.max(maxDb, value);
          }
        }
      });
    });

    // Fallback if no valid data
    if (!isFinite(minDb) || !isFinite(maxDb)) {
      return [-15, 15];
    }

    const padding = 2;
    const min = Math.floor((minDb - padding) / 5) * 5;
    const max = Math.ceil((maxDb + padding) / 5) * 5;

    if (deltaMode && canShowDelta) {
      const absMax = Math.max(Math.abs(min), Math.abs(max));
      return [-absMax, absMax];
    }

    return [Math.max(-20, min), Math.min(20, max)];
  }, [graphData, deltaMode, canShowDelta]);

  const getNumericSmoothing = useCallback((preset: SmoothingPreset): number => {
    switch (preset) {
      case "low": return 2;
      case "medium": return 5;
      case "high": return 8;
      default: return 5;
    }
  }, []);

  const getSmoothingPreset = useCallback((value: number): SmoothingPreset => {
    if (value <= 3) return "low";
    if (value <= 6) return "medium";
    return "high";
  }, []);

  return {
    graphData,
    curveConfigs,
    yDomain,
    canShowDelta,
    getNumericSmoothing,
    getSmoothingPreset,
    validationResult,
  };
}

export type { GraphDataPoint, CurveConfig };
