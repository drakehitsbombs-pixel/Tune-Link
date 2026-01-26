export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      curve_cache: {
        Row: {
          channel: string
          created_at: string
          curve_data: Json
          fetched_at: string
          file_ref: string
          id: string
          model_id: string | null
          source_url: string | null
        }
        Insert: {
          channel?: string
          created_at?: string
          curve_data?: Json
          fetched_at?: string
          file_ref: string
          id?: string
          model_id?: string | null
          source_url?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          curve_data?: Json
          fetched_at?: string
          file_ref?: string
          id?: string
          model_id?: string | null
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "curve_cache_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "headphone_models"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverables: {
        Row: {
          delivered_at: string | null
          id: string
          notes: string | null
          order_id: string
          preset_file: string | null
          screenshots: string[] | null
          tutorial_link: string | null
        }
        Insert: {
          delivered_at?: string | null
          id?: string
          notes?: string | null
          order_id: string
          preset_file?: string | null
          screenshots?: string[] | null
          tutorial_link?: string | null
        }
        Update: {
          delivered_at?: string | null
          id?: string
          notes?: string | null
          order_id?: string
          preset_file?: string | null
          screenshots?: string[] | null
          tutorial_link?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deliverables_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      free_trials: {
        Row: {
          bass_preference: string
          biggest_issue: string
          created_at: string
          device_type: string
          email: string
          eq_app: string
          genres: string[]
          id: string
          name: string | null
          presets_generated: Json | null
          treble_sensitive: boolean
        }
        Insert: {
          bass_preference: string
          biggest_issue: string
          created_at?: string
          device_type: string
          email: string
          eq_app: string
          genres: string[]
          id?: string
          name?: string | null
          presets_generated?: Json | null
          treble_sensitive?: boolean
        }
        Update: {
          bass_preference?: string
          biggest_issue?: string
          created_at?: string
          device_type?: string
          email?: string
          eq_app?: string
          genres?: string[]
          id?: string
          name?: string | null
          presets_generated?: Json | null
          treble_sensitive?: boolean
        }
        Relationships: []
      }
      headphone_models: {
        Row: {
          brand_name: string
          created_at: string
          file_refs: string[]
          full_name: string
          id: string
          model_name: string
          preferred_shop: string | null
          price: string | null
          review_link: string | null
          review_score: string | null
          shop_link: string | null
          source: string | null
          suffix_labels: string[] | null
          type: string
          updated_at: string
        }
        Insert: {
          brand_name: string
          created_at?: string
          file_refs?: string[]
          full_name: string
          id?: string
          model_name: string
          preferred_shop?: string | null
          price?: string | null
          review_link?: string | null
          review_score?: string | null
          shop_link?: string | null
          source?: string | null
          suffix_labels?: string[] | null
          type?: string
          updated_at?: string
        }
        Update: {
          brand_name?: string
          created_at?: string
          file_refs?: string[]
          full_name?: string
          id?: string
          model_name?: string
          preferred_shop?: string | null
          price?: string | null
          review_link?: string | null
          review_score?: string | null
          shop_link?: string | null
          source?: string | null
          suffix_labels?: string[] | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      index_metadata: {
        Row: {
          id: string
          last_synced_at: string | null
          model_count: number | null
          sync_error: string | null
          sync_status: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          last_synced_at?: string | null
          model_count?: number | null
          sync_error?: string | null
          sync_status?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          last_synced_at?: string | null
          model_count?: number | null
          sync_error?: string | null
          sync_status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      intake: {
        Row: {
          created_at: string
          device_type: string | null
          dislikes: string[] | null
          eq_app: string | null
          genre_notes: string | null
          genres: string[] | null
          goals: string[] | null
          headphone_model: string | null
          id: string
          notes: string | null
          order_id: string
          song1_url: string | null
          song2_url: string | null
          tips_type: string | null
          treble_sensitive: string | null
          uploads: string[] | null
          volume_level: string | null
        }
        Insert: {
          created_at?: string
          device_type?: string | null
          dislikes?: string[] | null
          eq_app?: string | null
          genre_notes?: string | null
          genres?: string[] | null
          goals?: string[] | null
          headphone_model?: string | null
          id?: string
          notes?: string | null
          order_id: string
          song1_url?: string | null
          song2_url?: string | null
          tips_type?: string | null
          treble_sensitive?: string | null
          uploads?: string[] | null
          volume_level?: string | null
        }
        Update: {
          created_at?: string
          device_type?: string | null
          dislikes?: string[] | null
          eq_app?: string | null
          genre_notes?: string | null
          genres?: string[] | null
          goals?: string[] | null
          headphone_model?: string | null
          id?: string
          notes?: string | null
          order_id?: string
          song1_url?: string | null
          song2_url?: string | null
          tips_type?: string | null
          treble_sensitive?: string | null
          uploads?: string[] | null
          volume_level?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "intake_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          addon_taste: boolean
          created_at: string
          email: string
          id: string
          intake_completed: boolean
          name: string
          package: string
          payment_status: string
          price_paid: number
          status: string
          turnaround_estimate: string | null
        }
        Insert: {
          addon_taste?: boolean
          created_at?: string
          email: string
          id?: string
          intake_completed?: boolean
          name: string
          package: string
          payment_status?: string
          price_paid?: number
          status?: string
          turnaround_estimate?: string | null
        }
        Update: {
          addon_taste?: boolean
          created_at?: string
          email?: string
          id?: string
          intake_completed?: boolean
          name?: string
          package?: string
          payment_status?: string
          price_paid?: number
          status?: string
          turnaround_estimate?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
          user_id: string
          username: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      revisions: {
        Row: {
          bass_feedback: string | null
          extra_notes: string | null
          fatigue_feedback: string | null
          id: string
          order_id: string
          requested_at: string
          status: string
          track_notes: string | null
          treble_feedback: string | null
          vocal_feedback: string | null
        }
        Insert: {
          bass_feedback?: string | null
          extra_notes?: string | null
          fatigue_feedback?: string | null
          id?: string
          order_id: string
          requested_at?: string
          status?: string
          track_notes?: string | null
          treble_feedback?: string | null
          vocal_feedback?: string | null
        }
        Update: {
          bass_feedback?: string | null
          extra_notes?: string | null
          fatigue_feedback?: string | null
          id?: string
          order_id?: string
          requested_at?: string
          status?: string
          track_notes?: string | null
          treble_feedback?: string | null
          vocal_feedback?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "revisions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      tune_likes: {
        Row: {
          created_at: string
          id: string
          tune_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          tune_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          tune_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tune_likes_tune_id_fkey"
            columns: ["tune_id"]
            isOneToOne: false
            referencedRelation: "tunes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tune_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tune_saves: {
        Row: {
          created_at: string
          id: string
          tune_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          tune_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          tune_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tune_saves_tune_id_fkey"
            columns: ["tune_id"]
            isOneToOne: false
            referencedRelation: "tunes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tune_saves_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tunes: {
        Row: {
          channel: string | null
          created_at: string
          custom_model_name: string | null
          description: string | null
          filters: Json
          forked_from_tune_id: string | null
          goal_tags: string[] | null
          id: string
          mode: string
          model_id: string | null
          overlay_model_ids: string[] | null
          owner_id: string
          smoothing: number | null
          target_id: string | null
          title: string
          updated_at: string
          visibility: string
        }
        Insert: {
          channel?: string | null
          created_at?: string
          custom_model_name?: string | null
          description?: string | null
          filters?: Json
          forked_from_tune_id?: string | null
          goal_tags?: string[] | null
          id?: string
          mode?: string
          model_id?: string | null
          overlay_model_ids?: string[] | null
          owner_id: string
          smoothing?: number | null
          target_id?: string | null
          title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          channel?: string | null
          created_at?: string
          custom_model_name?: string | null
          description?: string | null
          filters?: Json
          forked_from_tune_id?: string | null
          goal_tags?: string[] | null
          id?: string
          mode?: string
          model_id?: string | null
          overlay_model_ids?: string[] | null
          owner_id?: string
          smoothing?: number | null
          target_id?: string | null
          title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "tunes_forked_from_tune_id_fkey"
            columns: ["forked_from_tune_id"]
            isOneToOne: false
            referencedRelation: "tunes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tunes_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
