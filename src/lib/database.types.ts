export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      cities: {
        Row: {
          id: string
          latitude: number
          longitude: number
          name: string
          state: string
        }
        Insert: {
          id?: string
          latitude: number
          longitude: number
          name: string
          state: string
        }
        Update: {
          id?: string
          latitude?: number
          longitude?: number
          name?: string
          state?: string
        }
        Relationships: []
      }
      city_sport_coverage: {
        Row: {
          city_id: string
          last_imported_at: string | null
          sport_slug: string
          status: string
        }
        Insert: {
          city_id: string
          last_imported_at?: string | null
          sport_slug: string
          status: string
        }
        Update: {
          city_id?: string
          last_imported_at?: string | null
          sport_slug?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_sport_coverage_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_sport_coverage_sport_slug_fkey"
            columns: ["sport_slug"]
            isOneToOne: false
            referencedRelation: "sports"
            referencedColumns: ["slug"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          joined_at: string
          role: string
          user_id: string
        }
        Insert: {
          group_id: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_stats"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          city_id: string
          contact_url: string | null
          created_at: string
          created_by: string
          description: string | null
          id: string
          level: string | null
          location_id: string | null
          meets_days: number[] | null
          meets_time: string | null
          name: string
          sport_slug: string
        }
        Insert: {
          city_id: string
          contact_url?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          level?: string | null
          location_id?: string | null
          meets_days?: number[] | null
          meets_time?: string | null
          name: string
          sport_slug: string
        }
        Update: {
          city_id?: string
          contact_url?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          level?: string | null
          location_id?: string | null
          meets_days?: number[] | null
          meets_time?: string | null
          name?: string
          sport_slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "groups_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "groups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "groups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "groups_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "sport_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "groups_sport_slug_fkey"
            columns: ["sport_slug"]
            isOneToOne: false
            referencedRelation: "sports"
            referencedColumns: ["slug"]
          },
        ]
      }
      profiles: {
        Row: {
          active_sport_slug: string | null
          avatar_path: string | null
          birth_year: number | null
          city_id: string | null
          created_at: string
          display_name: string
          id: string
          neighborhood: string | null
          postal_code: string | null
          updated_at: string
        }
        Insert: {
          active_sport_slug?: string | null
          avatar_path?: string | null
          birth_year?: number | null
          city_id?: string | null
          created_at?: string
          display_name: string
          id: string
          neighborhood?: string | null
          postal_code?: string | null
          updated_at?: string
        }
        Update: {
          active_sport_slug?: string | null
          avatar_path?: string | null
          birth_year?: number | null
          city_id?: string | null
          created_at?: string
          display_name?: string
          id?: string
          neighborhood?: string | null
          postal_code?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_active_sport_slug_fkey"
            columns: ["active_sport_slug"]
            isOneToOne: false
            referencedRelation: "sports"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "profiles_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_submissions: {
        Row: {
          algo_version: string
          answers: Json
          axis_profile: Json
          created_at: string
          feedback: string | null
          id: string
          results: Json
          user_id: string
        }
        Insert: {
          algo_version: string
          answers: Json
          axis_profile: Json
          created_at?: string
          feedback?: string | null
          id?: string
          results: Json
          user_id: string
        }
        Update: {
          algo_version?: string
          answers?: Json
          axis_profile?: Json
          created_at?: string
          feedback?: string | null
          id?: string
          results?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_submissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_submissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sport_locations: {
        Row: {
          address: string | null
          city_id: string
          created_at: string
          id: string
          kind: string
          location: unknown
          name: string
          opening_hours: string | null
          phone: string | null
          source: string
          source_external_id: string | null
          sport_slug: string
          updated_at: string
          website: string | null
        }
        Insert: {
          address?: string | null
          city_id: string
          created_at?: string
          id?: string
          kind: string
          location: unknown
          name: string
          opening_hours?: string | null
          phone?: string | null
          source: string
          source_external_id?: string | null
          sport_slug: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          city_id?: string
          created_at?: string
          id?: string
          kind?: string
          location?: unknown
          name?: string
          opening_hours?: string | null
          phone?: string | null
          source?: string
          source_external_id?: string | null
          sport_slug?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sport_locations_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sport_locations_sport_slug_fkey"
            columns: ["sport_slug"]
            isOneToOne: false
            referencedRelation: "sports"
            referencedColumns: ["slug"]
          },
        ]
      }
      sports: {
        Row: {
          slug: string
        }
        Insert: {
          slug: string
        }
        Update: {
          slug?: string
        }
        Relationships: []
      }
    }
    Views: {
      group_stats: {
        Row: {
          group_id: string | null
          member_count: number | null
        }
        Relationships: []
      }
      public_profiles: {
        Row: {
          avatar_path: string | null
          display_name: string | null
          id: string | null
        }
        Insert: {
          avatar_path?: string | null
          display_name?: string | null
          id?: string | null
        }
        Update: {
          avatar_path?: string | null
          display_name?: string | null
          id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      dias_de_encontro_validos: { Args: { dias: number[] }; Returns: boolean }
      is_admin: { Args: { target_group: string }; Returns: boolean }
      is_member: { Args: { target_group: string }; Returns: boolean }
      nearby_locations: {
        Args: {
          p_lat: number
          p_lng: number
          p_radius_meters?: number
          p_sport_slug: string
        }
        Returns: {
          address: string
          city_name: string
          distance_meters: number
          id: string
          kind: string
          latitude: number
          longitude: number
          name: string
          opening_hours: string
          phone: string
          website: string
        }[]
      }
      shares_group_with: { Args: { target: string }; Returns: boolean }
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

