import { useMemo, useCallback } from "react";
import { FrequencyPoint, HeadphoneModel, TargetCurve } from "@/types/audio";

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
}

interface UseFrequencyGraphOptions {
  currentModel: HeadphoneModel | null;
  comparisonModels: HeadphoneModel[];
  target: TargetCurve | null;
  channelMode: ChannelMode;
  smoothing: number; // 0-10
  showTarget: boolean;
}

// Curve colors for models
const CURVE_COLORS = [
  "hsl(30, 90%, 55%)",   // Primary amber/orange
  "hsl(200, 80%, 60%)",  // Blue
  "hsl(150, 70%, 50%)",  // Green
  "hsl(280, 70%, 60%)",  // Purple
];

const TARGET_COLOR = "hsl(0, 0%, 60%)";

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

export function useFrequencyGraph({
  currentModel,
  comparisonModels,
  target,
  channelMode,
  smoothing,
  showTarget
}: UseFrequencyGraphOptions) {
  // Generate curve configurations
  const curveConfigs = useMemo((): CurveConfig[] => {
    const configs: CurveConfig[] = [];
    
    if (currentModel) {
      configs.push({
        id: currentModel.id,
        name: `${currentModel.brand} ${currentModel.name}`,
        color: CURVE_COLORS[0],
        visible: true
      });
    }
    
    comparisonModels.forEach((model, index) => {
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
  }, [currentModel, comparisonModels, target, showTarget]);

  // Generate graph data
  const graphData = useMemo((): GraphDataPoint[] => {
    if (!currentModel) return [];
    
    // Use current model's frequency points as reference
    const referencePoints = getCurveData(currentModel, channelMode);
    
    return referencePoints.map(point => {
      const dataPoint: GraphDataPoint = {
        freq: point.freq,
        logFreq: Math.log10(point.freq)
      };
      
      // Add current model data
      const currentData = smoothCurve(getCurveData(currentModel, channelMode), smoothing);
      const currentPoint = currentData.find(p => p.freq === point.freq);
      dataPoint[currentModel.id] = currentPoint?.db ?? 0;
      
      // Add comparison models data
      comparisonModels.forEach(model => {
        const modelData = smoothCurve(getCurveData(model, channelMode), smoothing);
        const modelPoint = modelData.find(p => p.freq === point.freq);
        dataPoint[model.id] = modelPoint?.db ?? 0;
      });
      
      // Add target data
      if (target && showTarget) {
        const targetPoint = target.curve.find(p => p.freq === point.freq);
        dataPoint[`target-${target.id}`] = targetPoint?.db ?? 0;
      }
      
      return dataPoint;
    });
  }, [currentModel, comparisonModels, target, channelMode, smoothing, showTarget]);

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
    
    return [Math.max(-20, min), Math.min(20, max)];
  }, [graphData]);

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
    getNumericSmoothing,
    getSmoothingPreset
  };
}

export type { GraphDataPoint, CurveConfig };
