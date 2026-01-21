import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { EQFilter, EQGoal } from "@/hooks/useEQGenerator";
import { ChannelMode } from "@/hooks/useFrequencyGraph";
import { useAuthContext } from "@/contexts/AuthContext";
import { Json } from "@/integrations/supabase/types";

export interface Tune {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  model_id: string | null;
  custom_model_name: string | null;
  goal_tags: string[];
  target_id: string | null;
  mode: "simple" | "pro";
  smoothing: number;
  channel: string;
  overlay_model_ids: string[];
  filters: EQFilter[];
  visibility: "private" | "unlisted" | "public";
  forked_from_tune_id: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  owner?: {
    id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
}

export interface CreateTuneInput {
  title: string;
  description?: string;
  model_id?: string;
  custom_model_name?: string;
  goal_tags?: string[];
  target_id?: string;
  mode?: "simple" | "pro";
  smoothing?: number;
  channel?: string;
  overlay_model_ids?: string[];
  filters: EQFilter[];
  visibility?: "private" | "unlisted" | "public";
  forked_from_tune_id?: string;
}

export interface UpdateTuneInput {
  title?: string;
  description?: string;
  visibility?: "private" | "unlisted" | "public";
}

// Helper to convert JSON to EQFilter array
function parseFilters(json: Json): EQFilter[] {
  if (!json || !Array.isArray(json)) return [];
  return json as unknown as EQFilter[];
}

// Fetch a single tune by ID
export function useTune(tuneId: string | undefined) {
  return useQuery({
    queryKey: ["tune", tuneId],
    queryFn: async (): Promise<Tune | null> => {
      if (!tuneId) return null;

      const { data, error } = await supabase
        .from("tunes")
        .select(`
          *,
          owner:profiles!owner_id(id, username, display_name, avatar_url)
        `)
        .eq("id", tuneId)
        .single();

      if (error) {
        if (error.code === "PGRST116") return null; // Not found
        throw error;
      }

      return {
        ...data,
        goal_tags: data.goal_tags || [],
        overlay_model_ids: data.overlay_model_ids || [],
        filters: parseFilters(data.filters),
        mode: data.mode as "simple" | "pro",
        visibility: data.visibility as "private" | "unlisted" | "public",
      };
    },
    enabled: !!tuneId,
  });
}

// Fetch tunes by owner
export function useUserTunes(profileId: string | undefined) {
  return useQuery({
    queryKey: ["user-tunes", profileId],
    queryFn: async (): Promise<Tune[]> => {
      if (!profileId) return [];

      const { data, error } = await supabase
        .from("tunes")
        .select(`
          *,
          owner:profiles!owner_id(id, username, display_name, avatar_url)
        `)
        .eq("owner_id", profileId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return (data || []).map((tune) => ({
        ...tune,
        goal_tags: tune.goal_tags || [],
        overlay_model_ids: tune.overlay_model_ids || [],
        filters: parseFilters(tune.filters),
        mode: tune.mode as "simple" | "pro",
        visibility: tune.visibility as "private" | "unlisted" | "public",
      }));
    },
    enabled: !!profileId,
  });
}

// Fetch public tunes feed with optional filters
export interface ExploreTunesFilters {
  search?: string;
  goalTags?: string[];
  sortBy?: "newest" | "oldest";
}

export function useExploreTunes(filters: ExploreTunesFilters = {}, limit: number = 50) {
  return useQuery({
    queryKey: ["explore-tunes", filters, limit],
    queryFn: async (): Promise<Tune[]> => {
      let query = supabase
        .from("tunes")
        .select(`
          *,
          owner:profiles!owner_id(id, username, display_name, avatar_url)
        `)
        .eq("visibility", "public");

      // Sort
      if (filters.sortBy === "oldest") {
        query = query.order("created_at", { ascending: true });
      } else {
        query = query.order("created_at", { ascending: false });
      }

      const { data, error } = await query.limit(limit);

      if (error) throw error;

      let results = (data || []).map((tune) => ({
        ...tune,
        goal_tags: tune.goal_tags || [],
        overlay_model_ids: tune.overlay_model_ids || [],
        filters: parseFilters(tune.filters),
        mode: tune.mode as "simple" | "pro",
        visibility: tune.visibility as "private" | "unlisted" | "public",
      }));

      // Client-side filtering for search and goal tags
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        results = results.filter(tune => 
          tune.title.toLowerCase().includes(searchLower) ||
          tune.model_id?.toLowerCase().includes(searchLower) ||
          tune.custom_model_name?.toLowerCase().includes(searchLower)
        );
      }

      if (filters.goalTags && filters.goalTags.length > 0) {
        results = results.filter(tune =>
          filters.goalTags!.some(tag => tune.goal_tags.includes(tag))
        );
      }

      return results;
    },
  });
}

// Fetch public tunes for a specific model
export function useModelTunes(modelId: string | undefined) {
  return useQuery({
    queryKey: ["model-tunes", modelId],
    queryFn: async (): Promise<Tune[]> => {
      if (!modelId) return [];

      const { data, error } = await supabase
        .from("tunes")
        .select(`
          *,
          owner:profiles!owner_id(id, username, display_name, avatar_url)
        `)
        .eq("model_id", modelId)
        .eq("visibility", "public")
        .order("created_at", { ascending: false })
        .limit(6);

      if (error) throw error;

      return (data || []).map((tune) => ({
        ...tune,
        goal_tags: tune.goal_tags || [],
        overlay_model_ids: tune.overlay_model_ids || [],
        filters: parseFilters(tune.filters),
        mode: tune.mode as "simple" | "pro",
        visibility: tune.visibility as "private" | "unlisted" | "public",
      }));
    },
    enabled: !!modelId,
  });
}

// Legacy public tunes (kept for compatibility)
export function usePublicTunes(limit: number = 20) {
  return useExploreTunes({}, limit);
}

// Create a new tune
export function useCreateTune() {
  const queryClient = useQueryClient();
  const { profile } = useAuthContext();

  return useMutation({
    mutationFn: async (input: CreateTuneInput): Promise<Tune> => {
      if (!profile) throw new Error("Must be logged in to create a tune");

      const { data, error } = await supabase
        .from("tunes")
        .insert({
          owner_id: profile.id,
          title: input.title,
          description: input.description || null,
          model_id: input.model_id || null,
          custom_model_name: input.custom_model_name || null,
          goal_tags: input.goal_tags || [],
          target_id: input.target_id || null,
          mode: input.mode || "simple",
          smoothing: input.smoothing || 5,
          channel: input.channel || "avg",
          overlay_model_ids: input.overlay_model_ids || [],
          filters: input.filters as unknown as Json,
          visibility: input.visibility || "unlisted",
          forked_from_tune_id: input.forked_from_tune_id || null,
        })
        .select()
        .single();

      if (error) throw error;

      return {
        ...data,
        goal_tags: data.goal_tags || [],
        overlay_model_ids: data.overlay_model_ids || [],
        filters: parseFilters(data.filters),
        mode: data.mode as "simple" | "pro",
        visibility: data.visibility as "private" | "unlisted" | "public",
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-tunes"] });
      queryClient.invalidateQueries({ queryKey: ["public-tunes"] });
    },
  });
}

// Update a tune
export function useUpdateTune() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      tuneId,
      input,
    }: {
      tuneId: string;
      input: UpdateTuneInput;
    }): Promise<Tune> => {
      const { data, error } = await supabase
        .from("tunes")
        .update({
          ...input,
          updated_at: new Date().toISOString(),
        })
        .eq("id", tuneId)
        .select()
        .single();

      if (error) throw error;

      return {
        ...data,
        goal_tags: data.goal_tags || [],
        overlay_model_ids: data.overlay_model_ids || [],
        filters: parseFilters(data.filters),
        mode: data.mode as "simple" | "pro",
        visibility: data.visibility as "private" | "unlisted" | "public",
      };
    },
    onSuccess: (_, { tuneId }) => {
      queryClient.invalidateQueries({ queryKey: ["tune", tuneId] });
      queryClient.invalidateQueries({ queryKey: ["user-tunes"] });
      queryClient.invalidateQueries({ queryKey: ["public-tunes"] });
    },
  });
}

// Delete a tune
export function useDeleteTune() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (tuneId: string): Promise<void> => {
      const { error } = await supabase
        .from("tunes")
        .delete()
        .eq("id", tuneId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-tunes"] });
      queryClient.invalidateQueries({ queryKey: ["public-tunes"] });
    },
  });
}

// Goal label mapping
export const goalLabels: Record<EQGoal, string> = {
  bass: "Add warmth",
  harsh: "Reduce harshness",
  vocal: "Vocal clarity",
  sibilance: "Tame sibilance",
  target: "Match target",
};

// Get goal label
export function getGoalLabel(goal: string): string {
  return goalLabels[goal as EQGoal] || goal;
}
