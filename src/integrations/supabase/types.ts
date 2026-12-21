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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      player_actions: {
        Row: {
          created_at: string
          item_id: string
          kind: string
          request_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          item_id: string
          kind: string
          request_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          item_id?: string
          kind?: string
          request_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_actions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_items: {
        Row: {
          item_id: string
          quantity: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          item_id: string
          quantity?: number
          user_id: string
        }
        Update: {
          item_id?: string
          quantity?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_mission_stats: {
        Row: {
          stat_key: string
          updated_at: string
          user_id: string
          val: number
        }
        ComputedFields: never
        Insert: {
          stat_key: string
          updated_at?: string
          user_id: string
          val?: number
        }
        Update: {
          stat_key?: string
          updated_at?: string
          user_id?: string
          val?: number
        }
        Relationships: []
      }
      player_missions: {
        Row: {
          claimed_at: string
          mission_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          mission_id: string
          user_id: string
        }
        Update: {
          claimed_at?: string
          mission_id?: string
          user_id?: string
        }
        Relationships: []
      }
      player_records: {
        Row: {
          stage: number
          time_ms: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          stage: number
          time_ms: number
          user_id: string
        }
        Update: {
          stage?: number
          time_ms?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_wallets: {
        Row: {
          coins: number
          equipped_skin: string
          last_bonus_date: string | null
          login_days: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coins?: number
          equipped_skin?: string
          last_bonus_date?: string | null
          login_days?: number
          user_id: string
        }
        Update: {
          coins?: number
          equipped_skin?: string
          last_bonus_date?: string | null
          login_days?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          id: string
          nickname: string
        }
        ComputedFields: never
        Insert: {
          id: string
          nickname?: string
        }
        Update: {
          id?: string
          nickname?: string
        }
        Relationships: []
      }
      player_stage_progress: {
        Row: {
          all_collected: boolean
          best_collected: number
          cleared: boolean
          reward_claimed: boolean
          reward_claimed_at: string | null
          stage: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          all_collected?: boolean
          best_collected?: number
          cleared?: boolean
          reward_claimed?: boolean
          reward_claimed_at?: string | null
          stage: number
          updated_at?: string
          user_id: string
        }
        Update: {
          all_collected?: boolean
          best_collected?: number
          cleared?: boolean
          reward_claimed?: boolean
          reward_claimed_at?: string | null
          stage?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_stage_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rta_runs: {
        Row: {
          finished_at: string | null
          id: string
          stage: number
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          finished_at?: string | null
          id?: string
          stage: number
          started_at?: string
          user_id: string
        }
        Update: {
          finished_at?: string | null
          id?: string
          stage?: number
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rta_runs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rta_scores: {
        Row: {
          achieved_at: string
          nickname: string
          stage: number
          time_ms: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achieved_at?: string
          nickname: string
          stage: number
          time_ms: number
          user_id: string
        }
        Update: {
          achieved_at?: string
          nickname?: string
          stage?: number
          time_ms?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rta_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_login_bonus: { Args: Record<PropertyKey, never>; Returns: Json }
      claim_mission_reward: {
        Args: { p_mission_id: string; p_reward_coins: number }
        Returns: number
      }
      consume_player_wing: { Args: { p_request: string }; Returns: undefined }
      draw_player_gacha: { Args: { p_request: string }; Returns: string }
      equip_player_skin: { Args: { p_skin: string }; Returns: undefined }
      record_stage7_result: {
        Args: { p_all: boolean; p_cleared: boolean; p_collected: number; p_total: number }
        Returns: Json
      }
      record_verified_score: {
        Args: { p_run: string; p_time: number; p_user: string }
        Returns: undefined
      }
      report_mission_activity: {
        Args: {
          p_cleared_stage?: number
          p_dashes: number
          p_jumps: number
          p_rta_stage0_ms?: number
        }
        Returns: Json
      }
      save_player_record: {
        Args: { p_stage: number; p_time: number }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
