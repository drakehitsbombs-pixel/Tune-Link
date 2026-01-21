import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuthContext } from "@/contexts/AuthContext";

// Get like count for a tune
export function useTuneLikeCount(tuneId: string | undefined) {
  return useQuery({
    queryKey: ["tune-like-count", tuneId],
    queryFn: async (): Promise<number> => {
      if (!tuneId) return 0;
      
      const { count, error } = await supabase
        .from("tune_likes")
        .select("*", { count: "exact", head: true })
        .eq("tune_id", tuneId);

      if (error) throw error;
      return count || 0;
    },
    enabled: !!tuneId,
  });
}

// Check if current user has liked a tune
export function useHasLikedTune(tuneId: string | undefined) {
  const { profile } = useAuthContext();
  
  return useQuery({
    queryKey: ["tune-liked", tuneId, profile?.id],
    queryFn: async (): Promise<boolean> => {
      if (!tuneId || !profile) return false;
      
      const { data, error } = await supabase
        .from("tune_likes")
        .select("id")
        .eq("tune_id", tuneId)
        .eq("user_id", profile.id)
        .maybeSingle();

      if (error) throw error;
      return !!data;
    },
    enabled: !!tuneId && !!profile,
  });
}

// Toggle like on a tune
export function useToggleLike() {
  const queryClient = useQueryClient();
  const { profile } = useAuthContext();

  return useMutation({
    mutationFn: async ({ tuneId, isLiked }: { tuneId: string; isLiked: boolean }) => {
      if (!profile) throw new Error("Must be logged in");

      if (isLiked) {
        // Unlike
        const { error } = await supabase
          .from("tune_likes")
          .delete()
          .eq("tune_id", tuneId)
          .eq("user_id", profile.id);
        if (error) throw error;
      } else {
        // Like
        const { error } = await supabase
          .from("tune_likes")
          .insert({ tune_id: tuneId, user_id: profile.id });
        if (error) throw error;
      }
    },
    onSuccess: (_, { tuneId }) => {
      queryClient.invalidateQueries({ queryKey: ["tune-liked", tuneId] });
      queryClient.invalidateQueries({ queryKey: ["tune-like-count", tuneId] });
    },
  });
}

// Check if current user has saved a tune
export function useHasSavedTune(tuneId: string | undefined) {
  const { profile } = useAuthContext();
  
  return useQuery({
    queryKey: ["tune-saved", tuneId, profile?.id],
    queryFn: async (): Promise<boolean> => {
      if (!tuneId || !profile) return false;
      
      const { data, error } = await supabase
        .from("tune_saves")
        .select("id")
        .eq("tune_id", tuneId)
        .eq("user_id", profile.id)
        .maybeSingle();

      if (error) throw error;
      return !!data;
    },
    enabled: !!tuneId && !!profile,
  });
}

// Toggle save on a tune
export function useToggleSave() {
  const queryClient = useQueryClient();
  const { profile } = useAuthContext();

  return useMutation({
    mutationFn: async ({ tuneId, isSaved }: { tuneId: string; isSaved: boolean }) => {
      if (!profile) throw new Error("Must be logged in");

      if (isSaved) {
        // Unsave
        const { error } = await supabase
          .from("tune_saves")
          .delete()
          .eq("tune_id", tuneId)
          .eq("user_id", profile.id);
        if (error) throw error;
      } else {
        // Save
        const { error } = await supabase
          .from("tune_saves")
          .insert({ tune_id: tuneId, user_id: profile.id });
        if (error) throw error;
      }
    },
    onSuccess: (_, { tuneId }) => {
      queryClient.invalidateQueries({ queryKey: ["tune-saved", tuneId] });
      queryClient.invalidateQueries({ queryKey: ["saved-tunes"] });
    },
  });
}

// Get user's saved tunes
export function useSavedTunes() {
  const { profile } = useAuthContext();
  
  return useQuery({
    queryKey: ["saved-tunes", profile?.id],
    queryFn: async () => {
      if (!profile) return [];
      
      const { data, error } = await supabase
        .from("tune_saves")
        .select(`
          id,
          created_at,
          tune:tunes(
            *,
            owner:profiles!owner_id(id, username, display_name, avatar_url)
          )
        `)
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      // Filter out null tunes (deleted) and transform
      return (data || [])
        .filter(item => item.tune)
        .map(item => ({
          ...item.tune,
          goal_tags: item.tune.goal_tags || [],
          overlay_model_ids: item.tune.overlay_model_ids || [],
          filters: item.tune.filters as any,
          mode: item.tune.mode as "simple" | "pro",
          visibility: item.tune.visibility as "private" | "unlisted" | "public",
          saved_at: item.created_at,
        }));
    },
    enabled: !!profile,
  });
}
