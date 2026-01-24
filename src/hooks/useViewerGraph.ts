import { useMemo, useCallback, useState } from "react";
import { useDebouncedValue } from "@/hooks/useDebounce";
import type { ViewerModel, ViewerStateV2 } from "@/hooks/useViewerStateV2";
import type { TargetCurve } from "@/types/audio";
import type { CurveConfig, GraphDataPoint, FrequencyPoint } from "@/components/viewer/ViewerFrequencyGraph";
import type { EQFilter } from "@/hooks/useEQGenerator";

export type ChannelMode = "left" | "right" | "avg";

// Curve colors
const CURVE_COLORS = [
  "hsl(30, 90%, 55%)",   // Orange - primary
  "hsl(200, 80%, 60%)",  // Blue
  "hsl(150, 70%, 50%)",  // Green
  "hsl(280, 70%, 60%)",  // Purple
  "hsl(340, 75%, 55%)",  // Pink
  "hsl(45, 85%, 55%)",   // Yellow
];

const TARGET_COLOR = "hsl(0, 0%, 60%)";
const DELTA_COLOR = "hsl(0, 70%, 55%)"; // Red for delta
const CORRECTED_COLOR = "hsl(140, 70%, 50%)"; // Green for corrected curve

// Simple smoothing function
function smoothCurve(points: FrequencyPoint[], level: number): FrequencyPoint[] {
  if (level <= 0 || points.length < 3) return points;
  
  const windowSize = Math.max(1, Math.floor(level / 2));
  return points.map((point, i) => {
    let sum = 0;
    let count = 0;
    for (let j = Math.max(0, i - windowSize); j <= Math.min(points.length - 1, i + windowSize); j++) {
      sum += points[j].db;
      count++;
    }
    return { freq: point.freq, db: sum / count };
  });
}

// Average left and right channels
function averageChannels(left: FrequencyPoint[], right: FrequencyPoint[]): FrequencyPoint[] {
  const minLength = Math.min(left.length, right.length);
  return left.slice(0, minLength).map((point, i) => ({
    freq: point.freq,
    db: (point.db + right[i].db) / 2,
  }));
}

// Get curve data for a specific channel
function getCurveData(
  curves: { left: FrequencyPoint[]; right: FrequencyPoint[] },
  channel: ChannelMode
): FrequencyPoint[] {
  if (channel === "left") return curves.left;
  if (channel === "right") return curves.right;
  return averageChannels(curves.left, curves.right);
}

// Normalize curve to a reference frequency
function normalizeCurve(points: FrequencyPoint[], refFreq: number): FrequencyPoint[] {
  const refPoint = points.reduce((closest, p) =>
    Math.abs(p.freq - refFreq) < Math.abs(closest.freq - refFreq) ? p : closest
  );
  const offset = refPoint.db;
  return points.map((p) => ({ freq: p.freq, db: p.db - offset }));
}

// Downsample for performance
function downsampleCurve(points: FrequencyPoint[], targetCount: number): FrequencyPoint[] {
  if (points.length <= targetCount) return points;
  
  const step = Math.floor(points.length / targetCount);
  const result: FrequencyPoint[] = [];
  
  for (let i = 0; i < points.length; i += step) {
    result.push(points[i]);
  }
  
  // Always include last point
  if (result[result.length - 1] !== points[points.length - 1]) {
    result.push(points[points.length - 1]);
  }
  
  return result;
}

// Apply EQ filters to a curve
function applyEQFilters(curve: FrequencyPoint[], filters: EQFilter[]): FrequencyPoint[] {
  return curve.map(point => {
    let totalEffect = 0;
    
    for (const filter of filters) {
      const logFreq = Math.log10(point.freq);
      const logCenter = Math.log10(filter.freq);
      const distance = logFreq - logCenter;
      
      let effect = 0;
      
      switch (filter.type) {
        case "peaking":
        case "notch": {
          const qFactor = filter.q || 1;
          const width = 1 / qFactor;
          effect = filter.gain * Math.exp(-Math.pow(distance / width, 2) * 2);
          break;
        }
        case "lowShelf": {
          const transition = 0.3;
          if (distance < -transition) {
            effect = filter.gain;
          } else if (distance < transition) {
            const t = (distance + transition) / (transition * 2);
            effect = filter.gain * (1 - t);
          }
          break;
        }
        case "highShelf": {
          const transition = 0.3;
          if (distance > transition) {
            effect = filter.gain;
          } else if (distance > -transition) {
            const t = (distance + transition) / (transition * 2);
            effect = filter.gain * t;
          }
          break;
        }
      }
      
      totalEffect += effect;
    }
    
    return {
      freq: point.freq,
      db: point.db + totalEffect
    };
  });
}

// Calculate residual error between corrected curve and target
export function calculateResidualError(
  corrected: FrequencyPoint[],
  target: FrequencyPoint[]
): { avgError: number; maxError: number; rmsError: number } {
  if (corrected.length === 0 || target.length === 0) {
    return { avgError: 0, maxError: 0, rmsError: 0 };
  }
  
  let totalError = 0;
  let maxError = 0;
  let sumSquaredError = 0;
  let count = 0;
  
  for (const correctedPoint of corrected) {
    // Find closest target point
    const targetPoint = target.reduce((closest, t) =>
      Math.abs(t.freq - correctedPoint.freq) < Math.abs(closest.freq - correctedPoint.freq) ? t : closest
    );
    
    if (targetPoint && Math.abs(targetPoint.freq - correctedPoint.freq) / correctedPoint.freq < 0.1) {
      const error = Math.abs(correctedPoint.db - targetPoint.db);
      totalError += error;
      maxError = Math.max(maxError, error);
      sumSquaredError += error * error;
      count++;
    }
  }
  
  return {
    avgError: count > 0 ? Math.round(totalError / count * 10) / 10 : 0,
    maxError: Math.round(maxError * 10) / 10,
    rmsError: count > 0 ? Math.round(Math.sqrt(sumSquaredError / count) * 10) / 10 : 0
  };
}

interface ModelCurveData {
  id: string;
  name: string;
  curves: {
    left: FrequencyPoint[];
    right: FrequencyPoint[];
  };
}

interface UseViewerGraphOptions {
  currentModel: ViewerModel | null;
  comparisonModels: ViewerModel[];
  state: ViewerStateV2;
  targetCurve: TargetCurve | null;
  // Actual curve data (from fetcher)
  currentModelCurves?: ModelCurveData | null;
  comparisonCurvesData?: ModelCurveData[];
}

export function useViewerGraph({
  currentModel,
  comparisonModels,
  state,
  targetCurve,
  currentModelCurves,
  comparisonCurvesData = [],
}: UseViewerGraphOptions) {
  // Debounce smoothing for slider interaction
  const debouncedSmoothing = useDebouncedValue(state.smoothing, 50);

  // Get normalization frequency
  const normalizeFreq = useMemo(() => {
    if (state.normalize === "1kHz") return 1000;
    if (state.normalize === "500Hz") return 500;
    return null;
  }, [state.normalize]);

  // Process a curve with smoothing, normalization, and downsampling
  const processCurve = useCallback(
    (points: FrequencyPoint[]): FrequencyPoint[] => {
      if (!points || points.length === 0) return [];
      
      let processed = smoothCurve(points, debouncedSmoothing);
      
      if (normalizeFreq) {
        processed = normalizeCurve(processed, normalizeFreq);
      }
      
      return downsampleCurve(processed, 200);
    },
    [debouncedSmoothing, normalizeFreq]
  );

  // Process current model curve
  const currentModelProcessed = useMemo(() => {
    if (!currentModelCurves) return null;
    
    return {
      main: processCurve(getCurveData(currentModelCurves.curves, state.channel)),
      left: processCurve(currentModelCurves.curves.left),
      right: processCurve(currentModelCurves.curves.right),
    };
  }, [currentModelCurves, state.channel, processCurve]);

  // Calculate corrected curve when EQ filters exist
  const correctedCurve = useMemo(() => {
    if (!currentModelProcessed?.main || !state.eqResult?.filters || state.eqResult.filters.length === 0) {
      return null;
    }
    if (!state.showEQPreview) return null;
    
    return applyEQFilters(currentModelProcessed.main, state.eqResult.filters);
  }, [currentModelProcessed?.main, state.eqResult?.filters, state.showEQPreview]);

  // Calculate residual error
  const residualError = useMemo(() => {
    if (!correctedCurve || !targetCurve) {
      return null;
    }
    
    let targetPoints = targetCurve.curve;
    if (normalizeFreq) {
      targetPoints = normalizeCurve(targetPoints, normalizeFreq);
    }
    
    return calculateResidualError(correctedCurve, targetPoints);
  }, [correctedCurve, targetCurve, normalizeFreq]);

  // Process comparison curves
  const comparisonProcessed = useMemo(() => {
    return comparisonCurvesData.map((model) => ({
      id: model.id,
      name: model.name,
      main: processCurve(getCurveData(model.curves, state.channel)),
      left: processCurve(model.curves.left),
      right: processCurve(model.curves.right),
    }));
  }, [comparisonCurvesData, state.channel, processCurve]);

  // Process target curve
  const targetProcessed = useMemo(() => {
    if (!targetCurve) return null;
    
    let points = targetCurve.curve;
    if (normalizeFreq) {
      points = normalizeCurve(points, normalizeFreq);
    }
    return downsampleCurve(points, 200);
  }, [targetCurve, normalizeFreq]);

  // Check if delta mode is active
  const isDeltaMode = state.mode === "pro" && state.deltaMode && comparisonProcessed.length === 1;

  // Generate curve configs
  const curveConfigs = useMemo((): CurveConfig[] => {
    const configs: CurveConfig[] = [];

    // Delta mode - show only the difference curve
    if (isDeltaMode && currentModel && comparisonProcessed[0]) {
      configs.push({
        id: "delta",
        name: `${currentModel.fullName} − ${comparisonProcessed[0].name}`,
        color: DELTA_COLOR,
        visible: true,
        isDelta: true,
      });
      
      // Optionally show target in delta mode
      if (targetCurve && state.targetVisible) {
        configs.push({
          id: `target-${targetCurve.id}`,
          name: targetCurve.name,
          color: TARGET_COLOR,
          visible: true,
          isTarget: true,
          isDashed: true,
        });
      }
      
      return configs;
    }

    // Show ghost L/R channels in Pro mode
    if (state.mode === "pro" && state.channel === "avg" && currentModelProcessed) {
      configs.push({
        id: `${currentModel?.id}-left-ghost`,
        name: "L",
        color: CURVE_COLORS[0],
        visible: true,
        isGhost: true,
      });
      configs.push({
        id: `${currentModel?.id}-right-ghost`,
        name: "R",
        color: CURVE_COLORS[0],
        visible: true,
        isGhost: true,
      });
    }

    // Current model
    if (currentModel && currentModelProcessed) {
      configs.push({
        id: currentModel.id,
        name: currentModel.fullName,
        color: CURVE_COLORS[0],
        visible: true,
      });
    }

    // Corrected curve (EQ preview)
    if (correctedCurve && state.showEQPreview) {
      configs.push({
        id: "corrected",
        name: "With EQ",
        color: CORRECTED_COLOR,
        visible: true,
        isCorrected: true,
      });
    }

    // Comparison models
    comparisonProcessed.forEach((model, index) => {
      const colorIndex = (index + 1) % CURVE_COLORS.length;
      
      // Ghost channels in Pro mode
      if (state.mode === "pro" && state.channel === "avg") {
        configs.push({
          id: `${model.id}-left-ghost`,
          name: "L",
          color: CURVE_COLORS[colorIndex],
          visible: true,
          isGhost: true,
        });
        configs.push({
          id: `${model.id}-right-ghost`,
          name: "R",
          color: CURVE_COLORS[colorIndex],
          visible: true,
          isGhost: true,
        });
      }
      
      configs.push({
        id: model.id,
        name: model.name,
        color: CURVE_COLORS[colorIndex],
        visible: true,
      });
    });

    // Target curve
    if (targetCurve && state.targetVisible) {
      configs.push({
        id: `target-${targetCurve.id}`,
        name: targetCurve.name,
        color: TARGET_COLOR,
        visible: true,
        isTarget: true,
        isDashed: true,
      });
    }

    return configs;
  }, [
    currentModel,
    currentModelProcessed,
    comparisonProcessed,
    targetCurve,
    correctedCurve,
    state.mode,
    state.channel,
    state.targetVisible,
    state.showEQPreview,
    isDeltaMode,
  ]);

  // Generate graph data points
  const graphData = useMemo((): GraphDataPoint[] => {
    if (!currentModelProcessed || !currentModelProcessed.main.length) {
      return [];
    }

    // Delta mode - calculate difference between two curves
    if (isDeltaMode && comparisonProcessed[0]) {
      return currentModelProcessed.main.map((point, i) => {
        const compValue = comparisonProcessed[0].main[i]?.db ?? 0;
        const deltaValue = point.db - compValue;
        
        const dataPoint: GraphDataPoint = {
          freq: point.freq,
          delta: deltaValue,
        };
        
        // Add target if visible
        if (targetProcessed && state.targetVisible) {
          dataPoint[`target-${targetCurve?.id}`] = targetProcessed[i]?.db ?? 0;
        }
        
        return dataPoint;
      });
    }

    return currentModelProcessed.main.map((point, i) => {
      const dataPoint: GraphDataPoint = {
        freq: point.freq,
      };

      // Ghost channels
      if (state.mode === "pro" && state.channel === "avg" && currentModel) {
        dataPoint[`${currentModel.id}-left-ghost`] = currentModelProcessed.left[i]?.db ?? 0;
        dataPoint[`${currentModel.id}-right-ghost`] = currentModelProcessed.right[i]?.db ?? 0;
      }

      // Main curve
      if (currentModel) {
        dataPoint[currentModel.id] = point.db;
      }

      // Corrected curve
      if (correctedCurve && state.showEQPreview) {
        dataPoint["corrected"] = correctedCurve[i]?.db ?? 0;
      }

      // Comparison curves
      comparisonProcessed.forEach((comp) => {
        if (state.mode === "pro" && state.channel === "avg") {
          dataPoint[`${comp.id}-left-ghost`] = comp.left[i]?.db ?? 0;
          dataPoint[`${comp.id}-right-ghost`] = comp.right[i]?.db ?? 0;
        }
        dataPoint[comp.id] = comp.main[i]?.db ?? 0;
      });

      // Target
      if (targetProcessed && state.targetVisible) {
        dataPoint[`target-${targetCurve?.id}`] = targetProcessed[i]?.db ?? 0;
      }

      return dataPoint;
    });
  }, [
    currentModel,
    currentModelProcessed,
    comparisonProcessed,
    targetCurve,
    targetProcessed,
    correctedCurve,
    state.mode,
    state.channel,
    state.targetVisible,
    state.showEQPreview,
    isDeltaMode,
  ]);

  // Calculate Y domain
  const yDomain = useMemo((): [number, number] => {
    if (graphData.length === 0) return [-15, 15];

    let minDb = Infinity;
    let maxDb = -Infinity;

    graphData.forEach((point) => {
      Object.keys(point).forEach((key) => {
        if (key !== "freq") {
          const value = point[key];
          if (isFinite(value)) {
            minDb = Math.min(minDb, value);
            maxDb = Math.max(maxDb, value);
          }
        }
      });
    });

    if (!isFinite(minDb) || !isFinite(maxDb)) {
      return [-15, 15];
    }

    const padding = 2;
    const min = Math.floor((minDb - padding) / 5) * 5;
    const max = Math.ceil((maxDb + padding) / 5) * 5;

    // For delta mode, make symmetric around zero
    if (isDeltaMode) {
      const absMax = Math.max(Math.abs(min), Math.abs(max));
      return [-absMax, absMax];
    }

    return [Math.max(-20, min), Math.min(20, max)];
  }, [graphData, isDeltaMode]);

  return {
    graphData,
    curveConfigs,
    yDomain,
    showGhostChannels: state.mode === "pro" && state.channel === "avg" && !isDeltaMode,
    isDeltaMode,
    correctedCurve,
    residualError,
  };
}
