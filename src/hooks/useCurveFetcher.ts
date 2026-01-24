import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchCurve,
  parseCurveTxt,
  validateCurve,
  type CurveData,
  type CurvePoint,
  type FetchCurveResult,
} from "@/lib/curveFetcher";
import { toast } from "sonner";

export interface UseCurveFetcherOptions {
  modelId?: string;
  fileRef?: string;
  enabled?: boolean;
}

export interface CurveFetchState {
  loading: boolean;
  error: string | null;
  curves: CurveData | null;
  source: FetchCurveResult["source"] | null;
}

// Hook for fetching a single curve
export function useCurve(options: UseCurveFetcherOptions) {
  const { modelId, fileRef, enabled = true } = options;

  return useQuery({
    queryKey: ["curve", modelId, fileRef],
    queryFn: async () => {
      if (!modelId || !fileRef) {
        throw new Error("Model ID and file reference are required");
      }
      return fetchCurve(modelId, fileRef);
    },
    enabled: enabled && !!modelId && !!fileRef,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}

// Hook for fetching multiple curves (for comparison overlays)
export function useCurves(
  requests: Array<{ modelId: string; fileRef: string }>
) {
  const [results, setResults] = useState<Map<string, FetchCurveResult>>(new Map());
  const [loading, setLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    if (requests.length === 0) return;
    
    setLoading(true);
    const newResults = new Map<string, FetchCurveResult>();
    
    await Promise.all(
      requests.map(async ({ modelId, fileRef }) => {
        const key = `${modelId}:${fileRef}`;
        try {
          const result = await fetchCurve(modelId, fileRef);
          newResults.set(key, result);
        } catch (error) {
          newResults.set(key, {
            success: false,
            error: error instanceof Error ? error.message : "Unknown error",
            source: "local",
          });
        }
      })
    );
    
    setResults(newResults);
    setLoading(false);
  }, [requests]);

  return { results, loading, fetchAll };
}

// Hook for importing curve data from text
export function useImportCurve() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      modelId,
      fileRef,
      text,
      channel,
    }: {
      modelId: string;
      fileRef: string;
      text: string;
      channel: "L" | "R" | "avg";
    }) => {
      // Parse the text into curve points
      const points = parseCurveTxt(text);
      
      // Validate the parsed curve
      const validation = validateCurve(points);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      // Store in database cache (requires admin role, will fail silently for non-admins)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase
        .from("curve_cache") as any)
        .upsert([{
          model_id: modelId,
          file_ref: fileRef,
          channel,
          curve_data: points,
          fetched_at: new Date().toISOString(),
        }], {
          onConflict: "model_id,file_ref,channel",
        });

      if (error) {
        console.warn("Failed to cache curve in database:", error.message);
        // Don't throw - the curve is still usable from local storage
      }

      // Store in localStorage as well
      const key = `tunelink_curve_${btoa(fileRef)}`;
      const existing = localStorage.getItem(key);
      let curves: CurveData = {};
      
      if (existing) {
        try {
          const entry = JSON.parse(existing);
          curves = entry.curves || {};
        } catch {
          // Ignore parse errors
        }
      }
      
      if (channel === "L") {
        curves.left = points;
      } else if (channel === "R") {
        curves.right = points;
      } else {
        curves.avg = points;
      }
      
      localStorage.setItem(key, JSON.stringify({
        curves,
        timestamp: Date.now(),
        source: "import",
      }));

      return { points, count: points.length };
    },
    onSuccess: (data) => {
      toast.success(`Imported ${data.count} frequency response points`);
      queryClient.invalidateQueries({ queryKey: ["curve"] });
    },
    onError: (error) => {
      toast.error(`Import failed: ${error.message}`);
    },
  });
}

// Hook for managing curve cache
export function useCurveCache() {
  const queryClient = useQueryClient();

  const clearCache = useCallback(() => {
    // Clear localStorage curves
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("tunelink_curve_")) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));

    // Invalidate React Query cache
    queryClient.invalidateQueries({ queryKey: ["curve"] });
    
    toast.success(`Cleared ${keysToRemove.length} cached curves`);
    return keysToRemove.length;
  }, [queryClient]);

  const getCacheStats = useCallback(() => {
    let count = 0;
    let size = 0;

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("tunelink_curve_")) {
        count++;
        const value = localStorage.getItem(key);
        if (value) {
          size += value.length * 2;
        }
      }
    }

    return { count, sizeKB: Math.round(size / 1024) };
  }, []);

  return { clearCache, getCacheStats };
}

// Hook for batch importing curves from a headphone model's file_refs
export function useBatchImportCurves() {
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [importing, setImporting] = useState(false);
  const queryClient = useQueryClient();

  const importFromTexts = useCallback(async (
    modelId: string,
    fileRefs: string[],
    textData: Record<string, { left?: string; right?: string; avg?: string }>
  ) => {
    setImporting(true);
    setProgress({ current: 0, total: fileRefs.length });
    
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < fileRefs.length; i++) {
      const fileRef = fileRefs[i];
      const data = textData[fileRef];
      
      if (!data) {
        errorCount++;
        continue;
      }

      try {
        // Import each channel that has data
        for (const [channelKey, text] of Object.entries(data)) {
          if (!text) continue;
          
          const channel = channelKey === "left" ? "L" : channelKey === "right" ? "R" : "avg";
          const points = parseCurveTxt(text);
          const validation = validateCurve(points);
          
          if (validation.valid) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            await (supabase
              .from("curve_cache") as any)
              .upsert([{
                model_id: modelId,
                file_ref: fileRef,
                channel,
                curve_data: points,
                fetched_at: new Date().toISOString(),
              }], {
                onConflict: "model_id,file_ref,channel",
              });
          }
        }
        
        successCount++;
      } catch (error) {
        console.error(`Failed to import ${fileRef}:`, error);
        errorCount++;
      }

      setProgress({ current: i + 1, total: fileRefs.length });
    }

    setImporting(false);
    queryClient.invalidateQueries({ queryKey: ["curve"] });

    return { successCount, errorCount };
  }, [queryClient]);

  return { importFromTexts, progress, importing };
}
