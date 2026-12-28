
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "employer_profiles": {
                  Row: {
                    "about": string,"company_name": string | null,"kind": Database["public"]['Enums']["employer_kind"],"role": Database["public"]['Enums']["user_role"],"user_id": string,"zone_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "about"?: string,"company_name"?: string | null,"kind": Database["public"]['Enums']["employer_kind"],"role"?: Database["public"]['Enums']["user_role"],"user_id": string,"zone_id": string
                  }
                  Update: {
                    "about"?: string,"company_name"?: string | null,"kind"?: Database["public"]['Enums']["employer_kind"],"role"?: Database["public"]['Enums']["user_role"],"user_id"?: string,"zone_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "employer_profiles_user_id_role_fkey"
      columns: ["user_id","role"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id","role"]
    },{
      foreignKeyName: "employer_profiles_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "zone_distances"
      referencedColumns: ["from_zone"]
    },{
      foreignKeyName: "employer_profiles_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "zone_distances"
      referencedColumns: ["to_zone"]
    },{
      foreignKeyName: "employer_profiles_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "zones"
      referencedColumns: ["id"]
    }
                  ]
                },"personal_data": {
                  Row: {
                    "birth_date": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_date": string,"user_id": string
                  }
                  Update: {
                    "birth_date"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "personal_data_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string,"id": string,"role": Database["public"]['Enums']["user_role"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name": string,"id": string,"role": Database["public"]['Enums']["user_role"]
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string,"id"?: string,"role"?: Database["public"]['Enums']["user_role"]
                  }
                  Relationships: [
                    
                  ]
                },"skills": {
                  Row: {
                    "id": string,"name_es": string,"name_pt": string,"position": number,"trade_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"name_es": string,"name_pt": string,"position": number,"trade_id": string
                  }
                  Update: {
                    "id"?: string,"name_es"?: string,"name_pt"?: string,"position"?: number,"trade_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "skills_trade_id_fkey"
      columns: ["trade_id"]
isOneToOne: false
      referencedRelation: "trades"
      referencedColumns: ["id"]
    }
                  ]
                },"trades": {
                  Row: {
                    "id": string,"name_es": string,"name_pt": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"name_es": string,"name_pt": string,"position": number
                  }
                  Update: {
                    "id"?: string,"name_es"?: string,"name_pt"?: string,"position"?: number
                  }
                  Relationships: [
                    
                  ]
                },"worker_availability": {
                  Row: {
                    "shift": Database["public"]['Enums']["day_shift"],"user_id": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "shift": Database["public"]['Enums']["day_shift"],"user_id": string,"weekday": number
                  }
                  Update: {
                    "shift"?: Database["public"]['Enums']["day_shift"],"user_id"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "worker_availability_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "worker_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"worker_profiles": {
                  Row: {
                    "about": string,"max_distance_km": number | null,"role": Database["public"]['Enums']["user_role"],"user_id": string,"zone_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "about"?: string,"max_distance_km"?: number | null,"role"?: Database["public"]['Enums']["user_role"],"user_id": string,"zone_id": string
                  }
                  Update: {
                    "about"?: string,"max_distance_km"?: number | null,"role"?: Database["public"]['Enums']["user_role"],"user_id"?: string,"zone_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "worker_profiles_user_id_role_fkey"
      columns: ["user_id","role"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id","role"]
    },{
      foreignKeyName: "worker_profiles_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "zone_distances"
      referencedColumns: ["from_zone"]
    },{
      foreignKeyName: "worker_profiles_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "zone_distances"
      referencedColumns: ["to_zone"]
    },{
      foreignKeyName: "worker_profiles_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "zones"
      referencedColumns: ["id"]
    }
                  ]
                },"worker_skills": {
                  Row: {
                    "level": Database["public"]['Enums']["skill_level"],"skill_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "level": Database["public"]['Enums']["skill_level"],"skill_id": string,"user_id": string
                  }
                  Update: {
                    "level"?: Database["public"]['Enums']["skill_level"],"skill_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "worker_skills_skill_id_fkey"
      columns: ["skill_id"]
isOneToOne: false
      referencedRelation: "skills"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "worker_skills_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "worker_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"zones": {
                  Row: {
                    "allows_jobs": boolean,"id": string,"latitude": number,"longitude": number,"name": string,"neighborhoods": string,"state": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allows_jobs": boolean,"id": string,"latitude": number,"longitude": number,"name": string,"neighborhoods"?: string,"state": string
                  }
                  Update: {
                    "allows_jobs"?: boolean,"id"?: string,"latitude"?: number,"longitude"?: number,"name"?: string,"neighborhoods"?: string,"state"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "zone_distances": {
                  Row: {
                    "from_zone": string,"km": number | null,"to_zone": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "ping":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"save_employer_profile":
{ Args: { "p_about"?: string,"p_birth_date": string,"p_company_name"?: string,"p_full_name": string,"p_kind": Database["public"]['Enums']["employer_kind"],"p_zone_id": string }; Returns: undefined
                           },
"save_worker_profile":
{ Args: { "p_about"?: string,"p_availability": Json,"p_birth_date": string,"p_full_name": string,"p_max_distance_km"?: number,"p_skills": Json,"p_zone_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "day_shift": "morning"|"afternoon"|"night","employer_kind": "person"|"company","skill_level": "basic"|"intermediate"|"advanced","user_role": "worker"|"employer"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "day_shift": ["morning", "afternoon", "night"],"employer_kind": ["person", "company"],"skill_level": ["basic", "intermediate", "advanced"],"user_role": ["worker", "employer"]
          }
        }
} as const
