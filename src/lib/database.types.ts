
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "contacts": {
                  Row: {
                    "phone": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "phone": string,"user_id": string
                  }
                  Update: {
                    "phone"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contacts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"employer_profiles": {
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
                },"job_addresses": {
                  Row: {
                    "address": string,"job_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"job_id": string
                  }
                  Update: {
                    "address"?: string,"job_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "job_addresses_job_id_fkey"
      columns: ["job_id"]
isOneToOne: true
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "job_addresses_job_id_fkey"
      columns: ["job_id"]
isOneToOne: true
      referencedRelation: "offers"
      referencedColumns: ["id"]
    }
                  ]
                },"job_skills": {
                  Row: {
                    "job_id": string,"level": Database["public"]['Enums']["skill_level"],"required": boolean,"skill_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "job_id": string,"level": Database["public"]['Enums']["skill_level"],"required": boolean,"skill_id": string
                  }
                  Update: {
                    "job_id"?: string,"level"?: Database["public"]['Enums']["skill_level"],"required"?: boolean,"skill_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "job_skills_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "job_skills_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "job_skills_skill_id_fkey"
      columns: ["skill_id"]
isOneToOne: false
      referencedRelation: "skills"
      referencedColumns: ["id"]
    }
                  ]
                },"jobs": {
                  Row: {
                    "begins_at": string,"closed_at": string | null,"created_at": string,"details": string,"employer_id": string,"ends_at": string,"ends_on": string,"id": string,"notified_count": number,"pay_cents": number,"pay_unit": Database["public"]['Enums']["pay_unit"],"slots": (string)[],"starts_at": string,"starts_on": string,"weekdays": (number)[],"zone_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "begins_at"?: never,"closed_at"?: string | null,"created_at"?: string,"details"?: string,"employer_id": string,"ends_at": string,"ends_on": string,"id": string,"notified_count"?: number,"pay_cents": number,"pay_unit": Database["public"]['Enums']["pay_unit"],"slots"?: never,"starts_at": string,"starts_on": string,"weekdays": (number)[],"zone_id": string
                  }
                  Update: {
                    "begins_at"?: never,"closed_at"?: string | null,"created_at"?: string,"details"?: string,"employer_id"?: string,"ends_at"?: string,"ends_on"?: string,"id"?: string,"notified_count"?: number,"pay_cents"?: number,"pay_unit"?: Database["public"]['Enums']["pay_unit"],"slots"?: never,"starts_at"?: string,"starts_on"?: string,"weekdays"?: (number)[],"zone_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "jobs_employer_id_fkey"
      columns: ["employer_id"]
isOneToOne: false
      referencedRelation: "employer_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "jobs_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "zone_distances"
      referencedColumns: ["from_zone"]
    },{
      foreignKeyName: "jobs_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "zone_distances"
      referencedColumns: ["to_zone"]
    },{
      foreignKeyName: "jobs_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "zones"
      referencedColumns: ["id"]
    }
                  ]
                },"matches": {
                  Row: {
                    "decided_at": string | null,"employer_id": string,"job_id": string,"status": Database["public"]['Enums']["match_status"],"worker_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "decided_at"?: string | null,"employer_id": string,"job_id": string,"status"?: Database["public"]['Enums']["match_status"],"worker_id": string
                  }
                  Update: {
                    "decided_at"?: string | null,"employer_id"?: string,"job_id"?: string,"status"?: Database["public"]['Enums']["match_status"],"worker_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_job_id_employer_id_fkey"
      columns: ["job_id","employer_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id","employer_id"]
    },{
      foreignKeyName: "matches_worker_id_fkey"
      columns: ["worker_id"]
isOneToOne: false
      referencedRelation: "worker_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"kind": Database["public"]['Enums']["message_kind"],"negotiation_id": string,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"created_at"?: string,"id": string,"kind": Database["public"]['Enums']["message_kind"],"negotiation_id": string,"sender_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["message_kind"],"negotiation_id"?: string,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_negotiation_id_fkey"
      columns: ["negotiation_id"]
isOneToOne: false
      referencedRelation: "deals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_negotiation_id_fkey"
      columns: ["negotiation_id"]
isOneToOne: false
      referencedRelation: "negotiations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"minimum_wages": {
                  Row: {
                    "hour_cents": number,"valid_from": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hour_cents": number,"valid_from": string
                  }
                  Update: {
                    "hour_cents"?: number,"valid_from"?: string
                  }
                  Relationships: [
                    
                  ]
                },"negotiations": {
                  Row: {
                    "employer_id": string,"id": string,"job_id": string,"proposal_id": string | null,"respond_by": string | null,"status": Database["public"]['Enums']["negotiation_status"],"updated_at": string,"worker_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "employer_id": string,"id"?: string,"job_id": string,"proposal_id"?: string | null,"respond_by"?: string | null,"status"?: Database["public"]['Enums']["negotiation_status"],"updated_at"?: string,"worker_id": string
                  }
                  Update: {
                    "employer_id"?: string,"id"?: string,"job_id"?: string,"proposal_id"?: string | null,"respond_by"?: string | null,"status"?: Database["public"]['Enums']["negotiation_status"],"updated_at"?: string,"worker_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "negotiations_employer_id_fkey"
      columns: ["employer_id"]
isOneToOne: false
      referencedRelation: "employer_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "negotiations_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "negotiations_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "negotiations_job_id_worker_id_fkey"
      columns: ["job_id","worker_id"]
isOneToOne: true
      referencedRelation: "applicants"
      referencedColumns: ["job_id","worker_id"]
    },{
      foreignKeyName: "negotiations_job_id_worker_id_fkey"
      columns: ["job_id","worker_id"]
isOneToOne: true
      referencedRelation: "matches"
      referencedColumns: ["job_id","worker_id"]
    },{
      foreignKeyName: "negotiations_proposal_id_fkey"
      columns: ["proposal_id"]
isOneToOne: true
      referencedRelation: "proposals"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "count": number,"created_at": string,"id": number,"job_id": string,"kind": Database["public"]['Enums']["notification_kind"],"negotiation_id": string | null,"read_at": string | null,"user_id": string,"worker_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"created_at"?: string,"id"?: never,"job_id": string,"kind": Database["public"]['Enums']["notification_kind"],"negotiation_id"?: string | null,"read_at"?: string | null,"user_id": string,"worker_id"?: string | null
                  }
                  Update: {
                    "count"?: number,"created_at"?: string,"id"?: never,"job_id"?: string,"kind"?: Database["public"]['Enums']["notification_kind"],"negotiation_id"?: string | null,"read_at"?: string | null,"user_id"?: string,"worker_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_negotiation_id_fkey"
      columns: ["negotiation_id"]
isOneToOne: false
      referencedRelation: "deals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_negotiation_id_fkey"
      columns: ["negotiation_id"]
isOneToOne: false
      referencedRelation: "negotiations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_worker_id_fkey"
      columns: ["worker_id"]
isOneToOne: false
      referencedRelation: "worker_profiles"
      referencedColumns: ["user_id"]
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
                },"proposals": {
                  Row: {
                    "begins_at": string,"ends_at": string,"ends_on": string,"id": string,"pay_cents": number,"pay_unit": Database["public"]['Enums']["pay_unit"],"starts_at": string,"starts_on": string,"weekdays": (number)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "begins_at"?: never,"ends_at": string,"ends_on": string,"id": string,"pay_cents": number,"pay_unit": Database["public"]['Enums']["pay_unit"],"starts_at": string,"starts_on": string,"weekdays": (number)[]
                  }
                  Update: {
                    "begins_at"?: never,"ends_at"?: string,"ends_on"?: string,"id"?: string,"pay_cents"?: number,"pay_unit"?: Database["public"]['Enums']["pay_unit"],"starts_at"?: string,"starts_on"?: string,"weekdays"?: (number)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "proposals_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "messages"
      referencedColumns: ["id"]
    }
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
            "applicants": {
                  Row: {
                    "decided_at": string | null,"job_id": string,"km": number | null,"score": number | null,"worker_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "matches_worker_id_fkey"
      columns: ["worker_id"]
isOneToOne: false
      referencedRelation: "worker_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"deals": {
                  Row: {
                    "employer_id": string,"id": string,"job_id": string,"other_name": string | null,"proposal_id": string | null,"proposed_by": string | null,"respond_by": string | null,"status": Database["public"]['Enums']["negotiation_status"],"updated_at": string,"worker_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["proposed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "negotiations_employer_id_fkey"
      columns: ["employer_id"]
isOneToOne: false
      referencedRelation: "employer_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "negotiations_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "negotiations_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "negotiations_job_id_worker_id_fkey"
      columns: ["job_id","worker_id"]
isOneToOne: true
      referencedRelation: "applicants"
      referencedColumns: ["job_id","worker_id"]
    },{
      foreignKeyName: "negotiations_job_id_worker_id_fkey"
      columns: ["job_id","worker_id"]
isOneToOne: true
      referencedRelation: "matches"
      referencedColumns: ["job_id","worker_id"]
    },{
      foreignKeyName: "negotiations_proposal_id_fkey"
      columns: ["proposal_id"]
isOneToOne: true
      referencedRelation: "proposals"
      referencedColumns: ["id"]
    }
                  ]
                },"offers": {
                  Row: {
                    "begins_at": string,"compatible": boolean | null,"decided_at": string | null,"details": string,"employer_about": string,"employer_kind": Database["public"]['Enums']["employer_kind"],"employer_name": string | null,"ends_at": string,"ends_on": string,"id": string,"km": number | null,"missing_skills": (string)[],"missing_slots": (string)[],"open": boolean | null,"pay_cents": number,"pay_unit": Database["public"]['Enums']["pay_unit"],"score": number | null,"starts_at": string,"starts_on": string,"status": Database["public"]['Enums']["match_status"],"too_far": boolean,"weekdays": (number)[],"zone_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "jobs_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "zone_distances"
      referencedColumns: ["from_zone"]
    },{
      foreignKeyName: "jobs_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "zone_distances"
      referencedColumns: ["to_zone"]
    },{
      foreignKeyName: "jobs_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "zones"
      referencedColumns: ["id"]
    }
                  ]
                },"zone_distances": {
                  Row: {
                    "from_zone": string,"km": number | null,"to_zone": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "accept_proposal":
{ Args: { "p_address"?: string,"p_phone": string,"p_proposal_id": string }; Returns: undefined
                           },
"choose_worker":
{ Args: { "p_job_id": string,"p_worker_id": string }; Returns: string
                           },
"close_job":
{ Args: { "p_job_id": string }; Returns: undefined
                           },
"decide":
{ Args: { "p_job_id": string,"p_status": Database["public"]['Enums']["match_status"] }; Returns: undefined
                           },
"end_negotiation":
{ Args: { "p_negotiation_id": string }; Returns: undefined
                           },
"ping":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"propose":
{ Args: { "p_address"?: string,"p_ends_at": string,"p_ends_on": string,"p_id": string,"p_negotiation_id": string,"p_pay_cents": number,"p_pay_unit": Database["public"]['Enums']["pay_unit"],"p_phone": string,"p_starts_at": string,"p_starts_on": string,"p_weekdays": (number)[] }; Returns: undefined
                           },
"publish_job":
{ Args: { "p_details"?: string,"p_ends_at": string,"p_ends_on": string,"p_id": string,"p_pay_cents": number,"p_pay_unit": Database["public"]['Enums']["pay_unit"],"p_skills": Json,"p_starts_at": string,"p_starts_on": string,"p_weekdays": (number)[],"p_zone_id": string }; Returns: undefined
                           },
"save_employer_profile":
{ Args: { "p_about"?: string,"p_birth_date": string,"p_company_name"?: string,"p_full_name": string,"p_kind": Database["public"]['Enums']["employer_kind"],"p_zone_id": string }; Returns: undefined
                           },
"save_worker_profile":
{ Args: { "p_about"?: string,"p_availability": Json,"p_birth_date": string,"p_full_name": string,"p_max_distance_km"?: number,"p_skills": Json,"p_zone_id": string }; Returns: undefined
                           },
"send_message":
{ Args: { "p_body": string,"p_id": string,"p_negotiation_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "day_shift": "morning"|"afternoon"|"night","employer_kind": "person"|"company","match_status": "pending"|"interested"|"dismissed","message_kind": "chosen"|"message"|"proposal"|"agreed"|"ended","negotiation_status": "open"|"agreed"|"ended","notification_kind": "new_job"|"workers_found"|"interest"|"job_closed"|"chosen"|"message"|"proposal"|"agreed"|"ended","pay_unit": "hour"|"day"|"month","skill_level": "basic"|"intermediate"|"advanced","user_role": "worker"|"employer"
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
            "day_shift": ["morning", "afternoon", "night"],"employer_kind": ["person", "company"],"match_status": ["pending", "interested", "dismissed"],"message_kind": ["chosen", "message", "proposal", "agreed", "ended"],"negotiation_status": ["open", "agreed", "ended"],"notification_kind": ["new_job", "workers_found", "interest", "job_closed", "chosen", "message", "proposal", "agreed", "ended"],"pay_unit": ["hour", "day", "month"],"skill_level": ["basic", "intermediate", "advanced"],"user_role": ["worker", "employer"]
          }
        }
} as const
