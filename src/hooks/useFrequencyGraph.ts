import { useMemo, useCallback } from "react";
import { FrequencyPoint, HeadphoneModel, TargetCurve } from "@/types/audio";
import { NormalizeOption } from "@/components/model-viewer/graph/ProGraphSettings";

export type ChannelMode = "left" | "right" | "avg";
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
  isGhost?: boolean; // For L/R ghost curves
  isDelta?: boolean; // For difference curve
}

interface UseFrequencyGraphOptions {
  currentModel: HeadphoneModel | null;
  comparisonModels: HeadphoneModel[];
  target: TargetCurve | null;
  channelMode: ChannelMode;
  smoothing: number; // 0-10
  showTarget: boolean;
  normalize?: NormalizeOption;
  deltaMode?: boolean;
  showChannelMismatch?: boolean;
}

// Curve colors for models
const CURVE_COLORS = [
  "hsl(30, 90%, 55%)",   // Primary amber/orange
  "hsl(200, 80%, 60%)",  // Blue
  "hsl(150, 70%, 50%)",  // Green
  "hsl(280, 70%, 60%)",  // Purple
  "hsl(340, 75%, 55%)",  // Pink
  "hsl(45, 85%, 55%)",   // Gold
];

const TARGET_COLOR = "hsl(0, 0%, 60%)";
const GHOST_OPACITY = 0.3;
const DELTA_COLOR = "hsl(0, 70%, 55%)";

// Simple moving average smoothing
function smoothCurve(points: FrequencyPoint[], smoothingLevel: number): FrequencyPoint[] {
  if (smoothingLevel === 0 || points.length < 3) return points;
  
  // Convert smoothing 0-10 to window size (1-11 points, odd numbers)
  const windowSize = Math.max(1, Math.floor(smoothingLevel) * 2 + 1);
  const halfWindow = Math.floor(windowSize / 2);
  
  return points.map((point, index) => {
    const start = Math.max(0, index - halfWindow);
    const end = Math.min(points.length, index + halfWindow + 1);
    const window = points.slice(start, end);
    const avgDb = window.reduce((sum, p) => sum + p.db, 0) / window.length;
    
    return { freq: point.freq, db: avgDb };
  });
}

// Average left and right channels
function averageChannels(left: FrequencyPoint[], right: FrequencyPoint[]): FrequencyPoint[] {
  return left.map((point, i) => ({
    freq: point.freq,
    db: (point.db + (right[i]?.db ?? point.db)) / 2
  }));
}

// Get curve data based on channel mode
function getCurveData(
  model: HeadphoneModel,
  channelMode: ChannelMode
): FrequencyPoint[] {
  switch (channelMode) {
    case "left":
      return model.curves.left;
    case "right":
      return model.curves.right;
    case "avg":
    default:
      return averageChannels(model.curves.left, model.curves.right);
  }
}

// Normalize curve to 0dB at a reference frequency
function normalizeCurve(
  points: FrequencyPoint[], 
  referenceFreq: number
): FrequencyPoint[] {
  // Find the closest point to reference frequency
  let closestPoint = points[0];
  let minDiff = Math.abs(points[0].freq - referenceFreq);
  
  for (const point of points) {
    const diff = Math.abs(point.freq - referenceFreq);
    if (diff < minDiff) {
      minDiff = diff;
      closestPoint = point;
    }
  }
  
  const offset = closestPoint.db;
  
  return points.map(point => ({
    freq: point.freq,
    db: point.db - offset
  }));
}

// Calculate difference between two curves
function calculateDelta(
  curveA: FrequencyPoint[],
  curveB: FrequencyPoint[]
): FrequencyPoint[] {
  return curveA.map((point, i) => ({
    freq: point.freq,
    db: point.db - (curveB[i]?.db ?? 0)
  }));
}

export function useFrequencyGraph({
  currentModel,
  comparisonModels,
  target,
  channelMode,
  smoothing,
  showTarget,
  normalize = "off",
  deltaMode = false,
  showChannelMismatch = false
}: UseFrequencyGraphOptions) {
  
  // Get normalization frequency
  const normalizeFreq = useMemo(() => {
    if (normalize === "1kHz") return 1000;
    if (normalize === "500Hz") return 500;
    return null;
  }, [normalize]);
  
  // Check if delta mode can be enabled (exactly 2 models)
  const canShowDelta = currentModel && comparisonModels.length === 1;

  // Generate curve configurations
  const curveConfigs = useMemo((): CurveConfig[] => {
    const configs: CurveConfig[] = [];
    
    // Delta mode - show only the difference curve
    if (deltaMode && canShowDelta) {
      configs.push({
        id: "delta",
        name: `${currentModel!.name} − ${comparisonModels[0].name}`,
        color: DELTA_COLOR,
        visible: true,
        isDelta: true
      });
      return configs;
    }
    
    // Ghost L/R curves for current model (shown behind average)
    if (showChannelMismatch && currentModel && channelMode === "avg") {
      configs.push({
        id: `${currentModel.id}-left-ghost`,
        name: `${currentModel.name} L`,
        color: CURVE_COLORS[0],
        visible: true,
        isGhost: true
      });
      configs.push({
        id: `${currentModel.id}-right-ghost`,
        name: `${currentModel.name} R`,
        color: CURVE_COLORS[0],
        visible: true,
        isGhost: true
      });
    }
    
    if (currentModel) {
      configs.push({
        id: currentModel.id,
        name: `${currentModel.brand} ${currentModel.name}`,
        color: CURVE_COLORS[0],
        visible: true
      });
    }
    
    comparisonModels.forEach((model, index) => {
      // Ghost L/R for comparison models
      if (showChannelMismatch && channelMode === "avg") {
        configs.push({
          id: `${model.id}-left-ghost`,
          name: `${model.name} L`,
          color: CURVE_COLORS[(index + 1) % CURVE_COLORS.length],
          visible: true,
          isGhost: true
        });
        configs.push({
          id: `${model.id}-right-ghost`,
          name: `${model.name} R`,
          color: CURVE_COLORS[(index + 1) % CURVE_COLORS.length],
          visible: true,
          isGhost: true
        });
      }
      
      configs.push({
        id: model.id,
        name: `${model.brand} ${model.name}`,
        color: CURVE_COLORS[(index + 1) % CURVE_COLORS.length],
        visible: true
      });
    });
    
    if (target && showTarget) {
      configs.push({
        id: `target-${target.id}`,
        name: target.name,
        color: TARGET_COLOR,
        visible: true,
        isTarget: true,
        isDashed: true
      });
    }
    
    return configs;
  }, [currentModel, comparisonModels, target, showTarget, deltaMode, canShowDelta, showChannelMismatch, channelMode]);

  // Generate graph data
  const graphData = useMemo((): GraphDataPoint[] => {
    if (!currentModel) return [];
    
    // Use current model's frequency points as reference
    const referencePoints = getCurveData(currentModel, channelMode);
    
    // Helper to process a curve with smoothing and optional normalization
    const processCurve = (points: FrequencyPoint[]) => {
      let processed = smoothCurve(points, smoothing);
      if (normalizeFreq) {
        processed = normalizeCurve(processed, normalizeFreq);
      }
      return processed;
    };
    
    // Delta mode - calculate difference
    if (deltaMode && canShowDelta) {
      const curveA = processCurve(getCurveData(currentModel, channelMode));
      const curveB = processCurve(getCurveData(comparisonModels[0], channelMode));
      const deltaCurve = calculateDelta(curveA, curveB);
      
      return referencePoints.map((point, i) => ({
        freq: point.freq,
        logFreq: Math.log10(point.freq),
        delta: deltaCurve[i]?.db ?? 0
      }));
    }
    
    return referencePoints.map((point, i) => {
      const dataPoint: GraphDataPoint = {
        freq: point.freq,
        logFreq: Math.log10(point.freq)
      };
      
      // Ghost L/R curves for current model
      if (showChannelMismatch && channelMode === "avg") {
        const leftData = processCurve(currentModel.curves.left);
        const rightData = processCurve(currentModel.curves.right);
        dataPoint[`${currentModel.id}-left-ghost`] = leftData[i]?.db ?? 0;
        dataPoint[`${currentModel.id}-right-ghost`] = rightData[i]?.db ?? 0;
      }
      
      // Add current model data
      const currentData = processCurve(getCurveData(currentModel, channelMode));
      dataPoint[currentModel.id] = currentData[i]?.db ?? 0;
      
      // Add comparison models data
      comparisonModels.forEach(model => {
        // Ghost L/R for comparison
        if (showChannelMismatch && channelMode === "avg") {
          const leftData = processCurve(model.curves.left);
          const rightData = processCurve(model.curves.right);
          dataPoint[`${model.id}-left-ghost`] = leftData[i]?.db ?? 0;
          dataPoint[`${model.id}-right-ghost`] = rightData[i]?.db ?? 0;
        }
        
        const modelData = processCurve(getCurveData(model, channelMode));
        dataPoint[model.id] = modelData[i]?.db ?? 0;
      });
      
      // Add target data
      if (target && showTarget) {
        let targetData = target.curve;
        if (normalizeFreq) {
          targetData = normalizeCurve(targetData, normalizeFreq);
        }
        const targetPoint = targetData.find(p => p.freq === point.freq);
        dataPoint[`target-${target.id}`] = targetPoint?.db ?? 0;
      }
      
      return dataPoint;
    });
  }, [currentModel, comparisonModels, target, channelMode, smoothing, showTarget, normalizeFreq, deltaMode, canShowDelta, showChannelMismatch]);

  // Get min/max dB for Y-axis domain
  const yDomain = useMemo((): [number, number] => {
    if (graphData.length === 0) return [-15, 15];
    
    let minDb = Infinity;
    let maxDb = -Infinity;
    
    graphData.forEach(point => {
      Object.keys(point).forEach(key => {
        if (key !== "freq" && key !== "logFreq") {
          minDb = Math.min(minDb, point[key]);
          maxDb = Math.max(maxDb, point[key]);
        }
      });
    });
    
    // Add padding
    const padding = 2;
    const min = Math.floor((minDb - padding) / 5) * 5;
    const max = Math.ceil((maxDb + padding) / 5) * 5;
    
    // For delta mode, center around 0
    if (deltaMode && canShowDelta) {
      const absMax = Math.max(Math.abs(min), Math.abs(max));
      return [-absMax, absMax];
    }
    
    return [Math.max(-20, min), Math.min(20, max)];
  }, [graphData, deltaMode, canShowDelta]);

  // Convert smoothing preset to numeric value
  const getNumericSmoothing = useCallback((preset: SmoothingPreset): number => {
    switch (preset) {
      case "low": return 2;
      case "medium": return 5;
      case "high": return 8;
      default: return 5;
    }
  }, []);

  // Convert numeric smoothing to preset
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
    getSmoothingPreset
  };
}

export type { GraphDataPoint, CurveConfig };
