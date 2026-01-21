import { useState, useCallback, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { HeadphoneModel, TargetsData, TargetCurve } from "@/types/audio";
import { ChannelMode, SmoothingPreset } from "@/hooks/useFrequencyGraph";
import { EQGoal, EQResult, EQConstraints, EQFilter } from "@/hooks/useEQGenerator";
import { NormalizeOption } from "@/components/model-viewer/graph/ProGraphSettings";
import modelsData from "@/data/models.json";
import targetsData from "@/data/targets.json";
import { toast } from "sonner";

const models = modelsData as HeadphoneModel[];
const targets = targetsData as TargetsData;

// Zoom state for graph interaction
export interface ZoomState {
  minFreq: number;
  maxFreq: number;
}

// Complete viewer state - single source of truth
export interface ViewerState {
  // Mode
  mode: "simple" | "pro";
  
  // Models
  selectedModels: HeadphoneModel[];  // First is primary, rest are comparisons
  hiddenModels: Set<string>;         // Model IDs that are hidden in legend
  pinnedCurves: Set<string>;         // Pinned curves in legend
  
  // Channel and smoothing
  channel: ChannelMode;
  smoothing: number;
  smoothingPreset: SmoothingPreset;
  
  // Target
  targetId: string;
  targetVisible: boolean;
  
  // Pro graph settings
  normalize: NormalizeOption;
  zoom: ZoomState;
  showChannelMismatch: boolean;
  deltaMode: boolean;
  
  // EQ state
  eqGoal: EQGoal | null;
  eqResult: EQResult | null;
  eqConstraints: EQConstraints;
  preamp: number;
}

// Default values for reset
export const DEFAULT_VIEWER_STATE: Omit<ViewerState, "selectedModels"> = {
  mode: "simple",
  hiddenModels: new Set(),
  pinnedCurves: new Set(),
  channel: "avg",
  smoothing: 5,
  smoothingPreset: "medium",
  targetId: "harman",
  targetVisible: true,
  normalize: "off",
  zoom: { minFreq: 20, maxFreq: 20000 },
  showChannelMismatch: false,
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
};

// URL state encoding/decoding
interface UrlEncodedState {
  comparisonIds?: string[];
  channel?: ChannelMode;
  target?: string;
  showTarget?: boolean;
  smoothing?: number;
  mode?: "simple" | "pro";
  goal?: EQGoal;
  constraints?: EQConstraints;
  filters?: EQFilter[];
}

function encodeState(state: UrlEncodedState): string {
  try {
    return btoa(JSON.stringify(state));
  } catch {
    return "";
  }
}

function decodeState(encoded: string): UrlEncodedState | null {
  try {
    return JSON.parse(atob(encoded));
  } catch {
    return null;
  }
}

export interface UseViewerStateReturn {
  // The state object
  state: ViewerState;
  
  // Derived values
  currentModel: HeadphoneModel | null;
  comparisonModels: HeadphoneModel[];
  targetCurve: TargetCurve | null;
  canShowDelta: boolean;
  maxComparisons: number;
  
  // State setters - grouped by category
  setMode: (mode: "simple" | "pro") => void;
  toggleMode: () => void;
  
  // Model management
  addComparison: (model: HeadphoneModel) => void;
  removeComparison: (modelId: string) => void;
  setHiddenModels: (models: Set<string>) => void;
  toggleModelVisibility: (modelId: string) => void;
  setPinnedCurves: (curves: Set<string>) => void;
  togglePinCurve: (curveId: string) => void;
  
  // Graph settings
  setChannel: (channel: ChannelMode) => void;
  setSmoothing: (value: number) => void;
  setSmoothingPreset: (preset: SmoothingPreset) => void;
  setTargetId: (id: string) => void;
  setTargetVisible: (visible: boolean) => void;
  setNormalize: (normalize: NormalizeOption) => void;
  setZoom: (zoom: ZoomState) => void;
  setShowChannelMismatch: (show: boolean) => void;
  setDeltaMode: (delta: boolean) => void;
  
  // EQ state
  setEQGoal: (goal: EQGoal | null) => void;
  setEQResult: (result: EQResult | null) => void;
  setEQConstraints: (constraints: EQConstraints) => void;
  setPreamp: (preamp: number) => void;
  onEQGenerated: (goal: EQGoal, result: EQResult, constraints: EQConstraints) => void;
  resetEQ: () => void;
  
  // Bulk operations
  resetView: () => void;
  
  // Sharing
  generateShareUrl: () => string;
}

export function useViewerState(
  primaryModel: HeadphoneModel | null,
  uploadedModels: HeadphoneModel[] = []
): UseViewerStateReturn {
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Combine database models with uploaded models
  const allModels = useMemo(() => [...models, ...uploadedModels], [uploadedModels]);
  
  // Core state - single useState for atomic updates
  const [state, setState] = useState<ViewerState>(() => {
    const mode = searchParams.get("mode") === "pro" ? "pro" : "simple";
    return {
      ...DEFAULT_VIEWER_STATE,
      mode,
      selectedModels: primaryModel ? [primaryModel] : [],
      hiddenModels: new Set(),
      pinnedCurves: new Set(),
    };
  });
  
  // Track if URL state has been restored
  const [urlStateRestored, setUrlStateRestored] = useState(false);
  
  // Restore state from URL on mount
  useEffect(() => {
    if (urlStateRestored || !primaryModel) return;
    
    const stateParam = searchParams.get("state");
    if (stateParam) {
      const decoded = decodeState(stateParam);
      if (decoded) {
        setState(prev => {
          const restoredComparisons = (decoded.comparisonIds || [])
            .map(cId => allModels.find(m => m.id === cId))
            .filter((m): m is HeadphoneModel => m !== undefined)
            .slice(0, prev.mode === "pro" ? 6 : 3);
          
          const newSmoothing = decoded.smoothing ?? prev.smoothing;
          let newPreset: SmoothingPreset = "medium";
          if (newSmoothing <= 3) newPreset = "low";
          else if (newSmoothing <= 6) newPreset = "medium";
          else newPreset = "high";
          
          return {
            ...prev,
            selectedModels: [primaryModel, ...restoredComparisons],
            channel: decoded.channel ?? prev.channel,
            targetId: decoded.target ?? prev.targetId,
            targetVisible: decoded.showTarget ?? prev.targetVisible,
            smoothing: newSmoothing,
            smoothingPreset: newPreset,
            eqGoal: decoded.goal ?? null,
            eqResult: decoded.filters ? { filters: decoded.filters, summary: ["Restored from shared link"] } : null,
            eqConstraints: decoded.constraints ?? prev.eqConstraints,
          };
        });
        
        toast.success("Settings restored from shared link");
      }
    }
    
    setUrlStateRestored(true);
  }, [urlStateRestored, primaryModel, searchParams, allModels]);
  
  // Update selected models when primary model changes
  useEffect(() => {
    if (primaryModel) {
      setState(prev => {
        const existingComparisons = prev.selectedModels.slice(1);
        return {
          ...prev,
          selectedModels: [primaryModel, ...existingComparisons],
        };
      });
    }
  }, [primaryModel]);

  // Derived values
  const currentModel = state.selectedModels[0] || null;
  const comparisonModels = state.selectedModels.slice(1);
  const targetCurve = state.targetId !== "off" ? targets[state.targetId] : null;
  const canShowDelta = currentModel && comparisonModels.length === 1;
  const maxComparisons = state.mode === "pro" ? 6 : 3;

  // Mode setters
  const setMode = useCallback((mode: "simple" | "pro") => {
    setState(prev => ({ ...prev, mode }));
    const newParams = new URLSearchParams(searchParams);
    if (mode === "pro") {
      newParams.set("mode", "pro");
    } else {
      newParams.delete("mode");
    }
    setSearchParams(newParams, { replace: true });
  }, [searchParams, setSearchParams]);

  const toggleMode = useCallback(() => {
    setMode(state.mode === "pro" ? "simple" : "pro");
  }, [state.mode, setMode]);

  // Model management
  const addComparison = useCallback((model: HeadphoneModel) => {
    setState(prev => {
      const currentComparisons = prev.selectedModels.slice(1);
      if (currentComparisons.length >= maxComparisons) return prev;
      if (currentComparisons.some(m => m.id === model.id)) return prev;
      return {
        ...prev,
        selectedModels: [...prev.selectedModels, model],
      };
    });
  }, [maxComparisons]);

  const removeComparison = useCallback((modelId: string) => {
    setState(prev => ({
      ...prev,
      selectedModels: prev.selectedModels.filter(m => m.id !== modelId || m === prev.selectedModels[0]),
    }));
  }, []);

  const setHiddenModels = useCallback((models: Set<string>) => {
    setState(prev => ({ ...prev, hiddenModels: models }));
  }, []);

  const toggleModelVisibility = useCallback((modelId: string) => {
    setState(prev => {
      const next = new Set(prev.hiddenModels);
      if (next.has(modelId)) {
        next.delete(modelId);
      } else {
        next.add(modelId);
      }
      return { ...prev, hiddenModels: next };
    });
  }, []);

  const setPinnedCurves = useCallback((curves: Set<string>) => {
    setState(prev => ({ ...prev, pinnedCurves: curves }));
  }, []);

  const togglePinCurve = useCallback((curveId: string) => {
    setState(prev => {
      const next = new Set(prev.pinnedCurves);
      if (next.has(curveId)) {
        next.delete(curveId);
      } else {
        next.add(curveId);
      }
      return { ...prev, pinnedCurves: next };
    });
  }, []);

  // Graph settings
  const setChannel = useCallback((channel: ChannelMode) => {
    setState(prev => ({ ...prev, channel }));
  }, []);

  const setSmoothing = useCallback((value: number) => {
    let preset: SmoothingPreset = "medium";
    if (value <= 3) preset = "low";
    else if (value <= 6) preset = "medium";
    else preset = "high";
    setState(prev => ({ ...prev, smoothing: value, smoothingPreset: preset }));
  }, []);

  const setSmoothingPreset = useCallback((preset: SmoothingPreset) => {
    const presetValues = { low: 2, medium: 5, high: 8 };
    setState(prev => ({ ...prev, smoothingPreset: preset, smoothing: presetValues[preset] }));
  }, []);

  const setTargetId = useCallback((targetId: string) => {
    setState(prev => ({ ...prev, targetId }));
  }, []);

  const setTargetVisible = useCallback((visible: boolean) => {
    setState(prev => ({ ...prev, targetVisible: visible }));
  }, []);

  const setNormalize = useCallback((normalize: NormalizeOption) => {
    setState(prev => ({ ...prev, normalize }));
  }, []);

  const setZoom = useCallback((zoom: ZoomState) => {
    setState(prev => ({ ...prev, zoom }));
  }, []);

  const setShowChannelMismatch = useCallback((show: boolean) => {
    setState(prev => ({ ...prev, showChannelMismatch: show }));
  }, []);

  const setDeltaMode = useCallback((delta: boolean) => {
    setState(prev => ({ ...prev, deltaMode: delta }));
  }, []);

  // EQ state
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
    }));
  }, []);

  // Bulk operations
  const resetView = useCallback(() => {
    setState(prev => ({
      ...DEFAULT_VIEWER_STATE,
      mode: prev.mode, // Keep current mode
      selectedModels: prev.selectedModels.slice(0, 1), // Keep only primary model
      hiddenModels: new Set(),
      pinnedCurves: new Set(),
    }));
    toast.success("View reset to defaults");
  }, []);

  // Generate shareable URL
  const generateShareUrl = useCallback((): string => {
    if (!currentModel) return window.location.href;
    
    const baseUrl = window.location.origin;
    const path = `/model/${currentModel.id}`;
    
    const stateToEncode: UrlEncodedState = {};
    
    if (comparisonModels.length > 0) {
      stateToEncode.comparisonIds = comparisonModels.map(m => m.id);
    }
    if (state.channel !== "avg") {
      stateToEncode.channel = state.channel;
    }
    if (state.targetId !== "harman") {
      stateToEncode.target = state.targetId;
    }
    if (!state.targetVisible) {
      stateToEncode.showTarget = state.targetVisible;
    }
    if (state.smoothing !== 5) {
      stateToEncode.smoothing = state.smoothing;
    }
    if (state.mode !== "simple") {
      stateToEncode.mode = state.mode;
    }
    if (state.eqGoal) {
      stateToEncode.goal = state.eqGoal;
    }
    if (state.eqResult?.filters && state.eqResult.filters.length > 0) {
      stateToEncode.filters = state.eqResult.filters;
    }
    
    const defaultConstraints = DEFAULT_VIEWER_STATE.eqConstraints;
    const hasCustomConstraints = 
      state.eqConstraints.bandCount !== defaultConstraints.bandCount ||
      state.eqConstraints.maxGain !== defaultConstraints.maxGain ||
      state.eqConstraints.qMin !== defaultConstraints.qMin ||
      state.eqConstraints.qMax !== defaultConstraints.qMax;
    
    if (hasCustomConstraints) {
      stateToEncode.constraints = state.eqConstraints;
    }
    
    const params = new URLSearchParams();
    if (state.mode === "pro") {
      params.set("mode", "pro");
    }
    
    if (Object.keys(stateToEncode).length > 0) {
      params.set("state", encodeState(stateToEncode));
    }
    
    const queryString = params.toString();
    return `${baseUrl}${path}${queryString ? `?${queryString}` : ""}`;
  }, [currentModel, comparisonModels, state]);

  return {
    state,
    currentModel,
    comparisonModels,
    targetCurve,
    canShowDelta,
    maxComparisons,
    
    setMode,
    toggleMode,
    
    addComparison,
    removeComparison,
    setHiddenModels,
    toggleModelVisibility,
    setPinnedCurves,
    togglePinCurve,
    
    setChannel,
    setSmoothing,
    setSmoothingPreset,
    setTargetId,
    setTargetVisible,
    setNormalize,
    setZoom,
    setShowChannelMismatch,
    setDeltaMode,
    
    setEQGoal,
    setEQResult,
    setEQConstraints,
    setPreamp,
    onEQGenerated,
    resetEQ,
    
    resetView,
    generateShareUrl,
  };
}
