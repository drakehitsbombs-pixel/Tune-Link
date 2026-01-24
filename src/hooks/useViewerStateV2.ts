import { useState, useCallback, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { EQGoal, EQResult, EQConstraints, EQFilter } from "@/hooks/useEQGenerator";
import { ChannelMode, SmoothingPreset } from "@/hooks/useFrequencyGraph";
import { NormalizeOption } from "@/components/model-viewer/graph/ProGraphSettings";
import { TargetCurve } from "@/types/audio";
import targetsData from "@/data/targets.json";
import { useModelById } from "@/hooks/useModelSearch";

interface TargetsData {
  [key: string]: TargetCurve;
}

const targets = targetsData as TargetsData;

// Minimal model info for the viewer
export interface ViewerModel {
  id: string;
  fullName: string;
  fileRef: string;
}

// Zoom state
export interface ZoomState {
  minFreq: number;
  maxFreq: number;
}

// Complete viewer state
export interface ViewerStateV2 {
  mode: "simple" | "pro";
  currentModel: ViewerModel | null;
  comparisons: ViewerModel[];
  channel: ChannelMode;
  smoothing: number;
  smoothingPreset: SmoothingPreset;
  targetId: string;
  targetVisible: boolean;
  normalize: NormalizeOption;
  zoom: ZoomState;
  deltaMode: boolean;
  eqGoal: EQGoal | null;
  eqResult: EQResult | null;
  eqConstraints: EQConstraints;
  preamp: number;
  preventClipping: boolean;
  showEQPreview: boolean;
}

const DEFAULT_STATE: Omit<ViewerStateV2, "currentModel"> = {
  mode: "simple",
  comparisons: [],
  channel: "avg",
  smoothing: 5,
  smoothingPreset: "medium",
  targetId: "harman",
  targetVisible: true,
  normalize: "1kHz",
  zoom: { minFreq: 20, maxFreq: 20000 },
  deltaMode: false,
  eqGoal: null,
  eqResult: null,
  eqConstraints: {
    bandCount: 8,
    maxGain: 6,
    qMin: 0.5,
    qMax: 6,
  },
  preamp: 0,
  preventClipping: true,
  showEQPreview: true,
};

interface UseViewerStateV2Options {
  modelId?: string;
  variantIndex?: number;
  initialMode?: "simple" | "pro";
}

export function useViewerStateV2(options: UseViewerStateV2Options) {
  const { modelId, variantIndex, initialMode = "simple" } = options;
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Fetch model from database
  const { data: dbModel, isLoading: modelLoading } = useModelById(modelId);

  // Core state
  const [state, setState] = useState<ViewerStateV2>(() => ({
    ...DEFAULT_STATE,
    mode: initialMode,
    currentModel: null,
  }));

  // Update current model when database model loads
  useEffect(() => {
    if (dbModel) {
      const fileRef = variantIndex !== undefined && variantIndex < dbModel.fileRefs.length
        ? dbModel.fileRefs[variantIndex]
        : dbModel.fileRefs[0];
      
      setState(prev => ({
        ...prev,
        currentModel: {
          id: dbModel.id,
          fullName: dbModel.fullName,
          fileRef,
        },
      }));
    }
  }, [dbModel, variantIndex]);

  // Derived values
  const currentModel = state.currentModel;
  const comparisonModels = state.comparisons;
  const maxComparisons = state.mode === "pro" ? 6 : 3;
  
  // Delta mode can only be enabled in Pro mode with exactly 1 comparison
  const canShowDelta = state.mode === "pro" && comparisonModels.length === 1;
  
  const targetCurve = useMemo(() => {
    if (!state.targetVisible || state.targetId === "off") return null;
    return targets[state.targetId] || null;
  }, [state.targetId, state.targetVisible]);

  // Mode
  const setMode = useCallback((mode: "simple" | "pro") => {
    setState(prev => {
      // Trim comparisons if switching to simple mode
      const newComparisons = mode === "simple" 
        ? prev.comparisons.slice(0, 3)
        : prev.comparisons;
      return { ...prev, mode, comparisons: newComparisons };
    });
    
    // Update URL
    const params = new URLSearchParams(searchParams);
    params.set("mode", mode);
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  const toggleMode = useCallback(() => {
    setMode(state.mode === "simple" ? "pro" : "simple");
  }, [state.mode, setMode]);

  // Comparisons
  const addComparison = useCallback((model: ViewerModel) => {
    setState(prev => {
      if (prev.comparisons.length >= maxComparisons) return prev;
      if (prev.comparisons.some(c => c.id === model.id && c.fileRef === model.fileRef)) return prev;
      return { ...prev, comparisons: [...prev.comparisons, model] };
    });
  }, [maxComparisons]);

  const removeComparison = useCallback((modelId: string) => {
    setState(prev => ({
      ...prev,
      comparisons: prev.comparisons.filter(c => c.id !== modelId),
    }));
  }, []);

  // Channel
  const setChannel = useCallback((channel: ChannelMode) => {
    setState(prev => ({ ...prev, channel }));
  }, []);

  // Smoothing
  const setSmoothing = useCallback((smoothing: number) => {
    setState(prev => ({ ...prev, smoothing }));
  }, []);

  const setSmoothingPreset = useCallback((preset: SmoothingPreset) => {
    const smoothingMap: Record<SmoothingPreset, number> = {
      low: 2,
      medium: 5,
      high: 8,
    };
    setState(prev => ({
      ...prev,
      smoothingPreset: preset,
      smoothing: smoothingMap[preset],
    }));
  }, []);

  // Target
  const setTargetId = useCallback((targetId: string) => {
    setState(prev => ({
      ...prev,
      targetId,
      targetVisible: targetId !== "off",
    }));
  }, []);

  const setTargetVisible = useCallback((visible: boolean) => {
    setState(prev => ({ ...prev, targetVisible: visible }));
  }, []);

  // Normalize
  const setNormalize = useCallback((normalize: NormalizeOption) => {
    setState(prev => ({ ...prev, normalize }));
  }, []);

  // Zoom
  const setZoom = useCallback((zoom: ZoomState) => {
    setState(prev => ({ ...prev, zoom }));
  }, []);

  // Delta mode
  const setDeltaMode = useCallback((deltaMode: boolean) => {
    setState(prev => ({ ...prev, deltaMode }));
  }, []);

  const toggleDeltaMode = useCallback(() => {
    setState(prev => ({ ...prev, deltaMode: !prev.deltaMode }));
  }, []);

  // EQ
  const setEQGoal = useCallback((goal: EQGoal | null) => {
    setState(prev => ({ ...prev, eqGoal: goal }));
  }, []);

  const setEQResult = useCallback((result: EQResult | null) => {
    setState(prev => ({ ...prev, eqResult: result }));
  }, []);

  const setEQConstraints = useCallback((constraints: EQConstraints) => {
    setState(prev => ({ ...prev, eqConstraints: constraints }));
  }, []);

  const setPreamp = useCallback((preamp: number) => {
    setState(prev => ({ ...prev, preamp }));
  }, []);

  const setPreventClipping = useCallback((preventClipping: boolean) => {
    setState(prev => ({ ...prev, preventClipping }));
  }, []);

  const setShowEQPreview = useCallback((showEQPreview: boolean) => {
    setState(prev => ({ ...prev, showEQPreview }));
  }, []);

  const onEQGenerated = useCallback((goal: EQGoal, result: EQResult, constraints: EQConstraints) => {
    setState(prev => ({
      ...prev,
      eqGoal: goal,
      eqResult: result,
      eqConstraints: constraints,
    }));
  }, []);

  const resetEQ = useCallback(() => {
    setState(prev => ({
      ...prev,
      eqGoal: null,
      eqResult: null,
      preamp: 0,
    }));
  }, []);

  // Reset view
  const resetView = useCallback(() => {
    setState(prev => ({
      ...DEFAULT_STATE,
      mode: prev.mode,
      currentModel: prev.currentModel,
    }));
  }, []);

  // Generate share URL
  const generateShareUrl = useCallback(() => {
    const shareState = {
      mode: state.mode,
      comparisons: state.comparisons.map(c => ({ id: c.id, fileRef: c.fileRef })),
      channel: state.channel,
      smoothing: state.smoothing,
      targetId: state.targetId,
      normalize: state.normalize,
      eqFilters: state.eqResult?.filters,
    };
    
    const encoded = btoa(JSON.stringify(shareState));
    const baseUrl = `${window.location.origin}/viewer/${modelId || ""}`;
    return `${baseUrl}?state=${encoded}`;
  }, [state, modelId]);

  return {
    state,
    currentModel,
    comparisonModels,
    targetCurve,
    maxComparisons,
    canShowDelta,
    modelLoading,
    setMode,
    toggleMode,
    addComparison,
    removeComparison,
    setChannel,
    setSmoothing,
    setSmoothingPreset,
    setTargetId,
    setTargetVisible,
    setNormalize,
    setZoom,
    setDeltaMode,
    toggleDeltaMode,
    setEQGoal,
    setEQResult,
    setEQConstraints,
    setPreamp,
    setPreventClipping,
    setShowEQPreview,
    onEQGenerated,
    resetEQ,
    resetView,
    generateShareUrl,
  };
}
