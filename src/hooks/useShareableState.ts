import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { ChannelMode, SmoothingPreset } from "@/hooks/useFrequencyGraph";
import { EQGoal, EQFilter, EQConstraints } from "@/hooks/useEQGenerator";
import { HeadphoneModel } from "@/types/audio";
import modelsData from "@/data/models.json";

const models = modelsData as HeadphoneModel[];

export interface ShareableState {
  comparisonIds: string[];
  channel: ChannelMode;
  target: string;
  showTarget: boolean;
  smoothing: number;
  mode: "simple" | "pro";
  goal?: EQGoal;
  constraints?: EQConstraints;
  filters?: EQFilter[];
}

/**
 * Encode state to URL-safe string
 */
function encodeState(state: Partial<ShareableState>): string {
  try {
    return btoa(JSON.stringify(state));
  } catch {
    return "";
  }
}

/**
 * Decode state from URL-safe string
 */
function decodeState(encoded: string): Partial<ShareableState> | null {
  try {
    return JSON.parse(atob(encoded));
  } catch {
    return null;
  }
}

/**
 * Hook for managing shareable URL state
 */
export function useShareableState() {
  const [searchParams, setSearchParams] = useSearchParams();

  /**
   * Parse initial state from URL on mount
   */
  const parseUrlState = useCallback((): Partial<ShareableState> | null => {
    const stateParam = searchParams.get("state");
    if (!stateParam) return null;
    
    const decoded = decodeState(stateParam);
    if (!decoded) return null;
    
    return decoded;
  }, [searchParams]);

  /**
   * Get comparison models from decoded state
   */
  const getComparisonModelsFromState = useCallback((state: Partial<ShareableState>): HeadphoneModel[] => {
    if (!state.comparisonIds || !Array.isArray(state.comparisonIds)) return [];
    
    return state.comparisonIds
      .map(id => models.find(m => m.id === id))
      .filter((m): m is HeadphoneModel => m !== undefined)
      .slice(0, 3);
  }, []);

  /**
   * Generate shareable URL with current state
   */
  const generateShareUrl = useCallback((
    currentModelId: string,
    state: ShareableState
  ): string => {
    const baseUrl = window.location.origin;
    const path = `/model/${currentModelId}`;
    
    // Only include non-default values to keep URL shorter
    const stateToEncode: Partial<ShareableState> = {};
    
    if (state.comparisonIds.length > 0) {
      stateToEncode.comparisonIds = state.comparisonIds;
    }
    if (state.channel !== "avg") {
      stateToEncode.channel = state.channel;
    }
    if (state.target !== "harman") {
      stateToEncode.target = state.target;
    }
    if (!state.showTarget) {
      stateToEncode.showTarget = state.showTarget;
    }
    if (state.smoothing !== 5) {
      stateToEncode.smoothing = state.smoothing;
    }
    if (state.mode !== "simple") {
      stateToEncode.mode = state.mode;
    }
    if (state.goal) {
      stateToEncode.goal = state.goal;
    }
    if (state.filters && state.filters.length > 0) {
      stateToEncode.filters = state.filters;
    }
    if (state.constraints) {
      // Only include non-default constraints
      const defaultConstraints = { bandCount: 8, maxGain: 6, qMin: 0.5, qMax: 6 };
      const hasCustomConstraints = 
        state.constraints.bandCount !== defaultConstraints.bandCount ||
        state.constraints.maxGain !== defaultConstraints.maxGain ||
        state.constraints.qMin !== defaultConstraints.qMin ||
        state.constraints.qMax !== defaultConstraints.qMax;
      
      if (hasCustomConstraints) {
        stateToEncode.constraints = state.constraints;
      }
    }
    
    // Build URL
    const params = new URLSearchParams();
    if (state.mode === "pro") {
      params.set("mode", "pro");
    }
    
    if (Object.keys(stateToEncode).length > 0) {
      params.set("state", encodeState(stateToEncode));
    }
    
    const queryString = params.toString();
    return `${baseUrl}${path}${queryString ? `?${queryString}` : ""}`;
  }, []);

  /**
   * Update URL with current mode only (for simple mode toggle)
   */
  const updateModeInUrl = useCallback((mode: "simple" | "pro") => {
    const newParams = new URLSearchParams(searchParams);
    if (mode === "pro") {
      newParams.set("mode", "pro");
    } else {
      newParams.delete("mode");
    }
    setSearchParams(newParams, { replace: true });
  }, [searchParams, setSearchParams]);

  return {
    parseUrlState,
    getComparisonModelsFromState,
    generateShareUrl,
    updateModeInUrl
  };
}
