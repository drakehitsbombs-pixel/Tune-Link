import { useState, useCallback, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import Fuse from "fuse.js";
import type { HeadphoneModel as DBHeadphoneModel } from "@/hooks/useHeadphoneModels";

const RECENT_MODELS_KEY = "tunelink_recent_models";
const MAX_RECENT = 8;

export interface SearchableModel {
  id: string;
  brandName: string;
  modelName: string;
  fullName: string;
  type: string;
  fileRefs: string[];
  suffixLabels: string[];
  price: string | null;
  shopLink: string | null;
  source: "database" | "local";
}

export interface RecentModel {
  id: string;
  fullName: string;
  type: string;
  viewedAt: number;
}

// Get recently viewed models from localStorage
function getRecentModels(): RecentModel[] {
  try {
    const stored = localStorage.getItem(RECENT_MODELS_KEY);
    if (!stored) return [];
    return JSON.parse(stored);
  } catch {
    return [];
  }
}

// Add a model to recently viewed
export function addToRecentModels(model: SearchableModel): void {
  try {
    const recent = getRecentModels();
    
    // Remove if already exists
    const filtered = recent.filter(r => r.id !== model.id);
    
    // Add to front
    const newRecent: RecentModel[] = [
      {
        id: model.id,
        fullName: model.fullName,
        type: model.type,
        viewedAt: Date.now(),
      },
      ...filtered,
    ].slice(0, MAX_RECENT);
    
    localStorage.setItem(RECENT_MODELS_KEY, JSON.stringify(newRecent));
  } catch {
    // Ignore localStorage errors
  }
}

// Clear recent models
export function clearRecentModels(): void {
  localStorage.removeItem(RECENT_MODELS_KEY);
}

// Transform database model to searchable model
function dbToSearchable(model: DBHeadphoneModel): SearchableModel {
  return {
    id: model.id,
    brandName: model.brand_name,
    modelName: model.model_name,
    fullName: model.full_name,
    type: model.type,
    fileRefs: model.file_refs,
    suffixLabels: model.suffix_labels,
    price: model.price,
    shopLink: model.shop_link,
    source: "database",
  };
}

// Fuse.js options for fuzzy search
const fuseOptions = {
  keys: [
    { name: "fullName", weight: 0.5 },
    { name: "brandName", weight: 0.3 },
    { name: "modelName", weight: 0.2 },
  ],
  threshold: 0.4, // Lower = stricter matching
  distance: 100,
  includeScore: true,
  minMatchCharLength: 2,
};

export interface SearchResult {
  model: SearchableModel;
  score: number;
  matchedVariant?: string;
}

export function useModelSearch(query: string, options?: { limit?: number }) {
  const { limit = 20 } = options || {};
  
  // Fetch all models from database (cached)
  const { data: dbModels, isLoading: modelsLoading } = useQuery({
    queryKey: ["all-headphone-models"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("headphone_models")
        .select("*")
        .order("full_name", { ascending: true });
      
      if (error) throw error;
      return (data || []).map(dbToSearchable);
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
  });

  // Create Fuse instance
  const fuse = useMemo(() => {
    if (!dbModels || dbModels.length === 0) return null;
    return new Fuse(dbModels, fuseOptions);
  }, [dbModels]);

  // Get recent models
  const recentModels = useMemo(() => getRecentModels(), []);

  // Search results
  const results = useMemo((): SearchResult[] => {
    if (!query.trim()) {
      // Return recent models when no query
      if (dbModels && recentModels.length > 0) {
        return recentModels
          .map(recent => {
            const model = dbModels.find(m => m.id === recent.id);
            return model ? { model, score: 0 } : null;
          })
          .filter((r): r is SearchResult => r !== null)
          .slice(0, limit);
      }
      // Return first N models if no recent
      return (dbModels || []).slice(0, limit).map(model => ({ model, score: 0 }));
    }

    if (!fuse) return [];

    // Perform fuzzy search
    const fuseResults = fuse.search(query, { limit });
    
    return fuseResults.map(result => ({
      model: result.item,
      score: result.score || 0,
    }));
  }, [query, fuse, dbModels, recentModels, limit]);

  // Get model by ID
  const getModelById = useCallback((id: string): SearchableModel | undefined => {
    return dbModels?.find(m => m.id === id);
  }, [dbModels]);

  return {
    results,
    isLoading: modelsLoading,
    isEmpty: results.length === 0,
    hasQuery: query.trim().length > 0,
    recentModels,
    getModelById,
    totalModels: dbModels?.length || 0,
  };
}

// Hook for getting a specific model by ID
export function useModelById(id: string | undefined) {
  return useQuery({
    queryKey: ["headphone-model", id],
    queryFn: async () => {
      if (!id) throw new Error("No model ID provided");
      
      const { data, error } = await supabase
        .from("headphone_models")
        .select("*")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      return dbToSearchable(data);
    },
    enabled: !!id,
  });
}
