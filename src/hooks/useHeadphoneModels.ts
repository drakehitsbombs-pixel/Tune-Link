import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface HeadphoneModel {
  id: string;
  brand_name: string;
  model_name: string;
  full_name: string;
  type: string;
  file_refs: string[];
  suffix_labels: string[];
  price: string | null;
  shop_link: string | null;
  review_score: string | null;
  review_link: string | null;
  preferred_shop: string | null;
  created_at: string;
  updated_at: string;
}

export interface IndexMetadata {
  id: string;
  last_synced_at: string | null;
  model_count: number;
  sync_status: "idle" | "syncing" | "error";
  sync_error: string | null;
  updated_at: string;
}

// Fetch all headphone models
export function useHeadphoneModels(searchQuery?: string, limit = 50) {
  return useQuery({
    queryKey: ["headphone-models", searchQuery, limit],
    queryFn: async () => {
      let query = supabase
        .from("headphone_models")
        .select("*")
        .order("full_name", { ascending: true })
        .limit(limit);

      if (searchQuery && searchQuery.trim()) {
        query = query.ilike("full_name", `%${searchQuery.trim()}%`);
      }

      const { data, error } = await query;
      
      if (error) throw error;
      return data as HeadphoneModel[];
    },
  });
}

// Fetch models by brand
export function useHeadphoneModelsByBrand(brandName?: string) {
  return useQuery({
    queryKey: ["headphone-models-by-brand", brandName],
    queryFn: async () => {
      if (!brandName) return [];
      
      const { data, error } = await supabase
        .from("headphone_models")
        .select("*")
        .eq("brand_name", brandName)
        .order("model_name", { ascending: true });
      
      if (error) throw error;
      return data as HeadphoneModel[];
    },
    enabled: !!brandName,
  });
}

// Fetch unique brands
export function useHeadphoneBrands() {
  return useQuery({
    queryKey: ["headphone-brands"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("headphone_models")
        .select("brand_name")
        .order("brand_name", { ascending: true });
      
      if (error) throw error;
      
      // Get unique brands
      const brands = [...new Set(data.map(d => d.brand_name))];
      return brands;
    },
  });
}

// Fetch index metadata
export function useIndexMetadata() {
  return useQuery({
    queryKey: ["index-metadata"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("index_metadata")
        .select("*")
        .eq("id", "squiglink")
        .single();
      
      if (error) throw error;
      return data as IndexMetadata;
    },
    refetchInterval: (query) => {
      // Poll more frequently when syncing
      const status = query.state.data?.sync_status;
      return status === "syncing" ? 2000 : false;
    },
  });
}

// Trigger sync mutation
export function useSyncSquiglink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      // Get current session to include auth token
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error("Authentication required");
      }

      const { data, error } = await supabase.functions.invoke("sync-squiglink", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      // Invalidate queries to refetch fresh data
      queryClient.invalidateQueries({ queryKey: ["headphone-models"] });
      queryClient.invalidateQueries({ queryKey: ["headphone-brands"] });
      queryClient.invalidateQueries({ queryKey: ["index-metadata"] });
    },
  });
}

// Get model count
export function useHeadphoneModelCount() {
  return useQuery({
    queryKey: ["headphone-model-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("headphone_models")
        .select("*", { count: "exact", head: true });
      
      if (error) throw error;
      return count || 0;
    },
  });
}
