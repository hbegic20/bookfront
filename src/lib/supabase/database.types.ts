
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "assistant_conversations": {
                  Row: {
                    "created_at": string,"customer_name": string | null,"customer_phone": string | null,"handoff_reason": string | null,"id": string,"locale": string,"public_token": string,"status": Database["public"]['Enums']["assistant_status"],"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_name"?: string | null,"customer_phone"?: string | null,"handoff_reason"?: string | null,"id"?: string,"locale"?: string,"public_token"?: string,"status"?: Database["public"]['Enums']["assistant_status"],"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"customer_name"?: string | null,"customer_phone"?: string | null,"handoff_reason"?: string | null,"id"?: string,"locale"?: string,"public_token"?: string,"status"?: Database["public"]['Enums']["assistant_status"],"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assistant_conversations_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"assistant_messages": {
                  Row: {
                    "content": string,"conversation_id": string,"created_at": string,"id": string,"role": Database["public"]['Enums']["assistant_role"],"tenant_id": string,"tool_name": string | null,"tool_payload": Json | null
                  }
                  ComputedFields: never
                  Insert: {
                    "content"?: string,"conversation_id": string,"created_at"?: string,"id"?: string,"role": Database["public"]['Enums']["assistant_role"],"tenant_id": string,"tool_name"?: string | null,"tool_payload"?: Json | null
                  }
                  Update: {
                    "content"?: string,"conversation_id"?: string,"created_at"?: string,"id"?: string,"role"?: Database["public"]['Enums']["assistant_role"],"tenant_id"?: string,"tool_name"?: string | null,"tool_payload"?: Json | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "assistant_messages_conversation_id_tenant_id_fkey"
      columns: ["conversation_id","tenant_id"]
isOneToOne: false
      referencedRelation: "assistant_conversations"
      referencedColumns: ["id","tenant_id"]
    },{
      foreignKeyName: "assistant_messages_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "created_at": string,"customer_id": string,"customer_note": string,"days": number | null,"ends_at": string | null,"id": string,"internal_note": string,"price": number | null,"public_token": string,"service_id": string,"staff_id": string | null,"start_date": string | null,"starts_at": string | null,"status": Database["public"]['Enums']["booking_status"],"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id": string,"customer_note"?: string,"days"?: number | null,"ends_at"?: string | null,"id"?: string,"internal_note"?: string,"price"?: number | null,"public_token"?: string,"service_id": string,"staff_id"?: string | null,"start_date"?: string | null,"starts_at"?: string | null,"status"?: Database["public"]['Enums']["booking_status"],"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string,"customer_note"?: string,"days"?: number | null,"ends_at"?: string | null,"id"?: string,"internal_note"?: string,"price"?: number | null,"public_token"?: string,"service_id"?: string,"staff_id"?: string | null,"start_date"?: string | null,"starts_at"?: string | null,"status"?: Database["public"]['Enums']["booking_status"],"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"closures": {
                  Row: {
                    "date_from": string,"date_to": string,"id": string,"reason": string,"staff_id": string | null,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "date_from": string,"date_to": string,"id"?: string,"reason"?: string,"staff_id"?: string | null,"tenant_id": string
                  }
                  Update: {
                    "date_from"?: string,"date_to"?: string,"id"?: string,"reason"?: string,"staff_id"?: string | null,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "closures_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "closures_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "created_at": string,"email": string | null,"id": string,"name": string,"phone": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"id"?: string,"name": string,"phone": string,"tenant_id": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"id"?: string,"name"?: string,"phone"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"gallery_captions": {
                  Row: {
                    "caption": string,"key": string,"tenant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "caption": string,"key": string,"tenant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "caption"?: string,"key"?: string,"tenant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "gallery_captions_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"p256dh": string,"tenant_id": string,"user_agent": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"p256dh": string,"tenant_id": string,"user_agent"?: string,"user_id": string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"p256dh"?: string,"tenant_id"?: string,"user_agent"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"quote_requests": {
                  Row: {
                    "booking_id": string | null,"created_at": string,"customer_id": string,"id": string,"message": string,"photo_paths": (string)[],"public_token": string,"quoted_at": string | null,"quoted_days": number | null,"quoted_price": number | null,"service_id": string | null,"status": Database["public"]['Enums']["quote_status"],"tenant_id": string,"vehicle": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id"?: string | null,"created_at"?: string,"customer_id": string,"id"?: string,"message"?: string,"photo_paths"?: (string)[],"public_token"?: string,"quoted_at"?: string | null,"quoted_days"?: number | null,"quoted_price"?: number | null,"service_id"?: string | null,"status"?: Database["public"]['Enums']["quote_status"],"tenant_id": string,"vehicle"?: string
                  }
                  Update: {
                    "booking_id"?: string | null,"created_at"?: string,"customer_id"?: string,"id"?: string,"message"?: string,"photo_paths"?: (string)[],"public_token"?: string,"quoted_at"?: string | null,"quoted_days"?: number | null,"quoted_price"?: number | null,"service_id"?: string | null,"status"?: Database["public"]['Enums']["quote_status"],"tenant_id"?: string,"vehicle"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quote_requests_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quote_requests_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quote_requests_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quote_requests_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"services": {
                  Row: {
                    "description": string,"duration_days": number | null,"duration_minutes": number | null,"id": string,"is_active": boolean,"name": string,"price_from": number | null,"price_to": number | null,"sort": number,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string,"duration_days"?: number | null,"duration_minutes"?: number | null,"id"?: string,"is_active"?: boolean,"name": string,"price_from"?: number | null,"price_to"?: number | null,"sort"?: number,"tenant_id": string
                  }
                  Update: {
                    "description"?: string,"duration_days"?: number | null,"duration_minutes"?: number | null,"id"?: string,"is_active"?: boolean,"name"?: string,"price_from"?: number | null,"price_to"?: number | null,"sort"?: number,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "services_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"staff": {
                  Row: {
                    "bio": string,"id": string,"is_active": boolean,"name": string,"photo_path": string | null,"sort": number,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bio"?: string,"id"?: string,"is_active"?: boolean,"name": string,"photo_path"?: string | null,"sort"?: number,"tenant_id": string
                  }
                  Update: {
                    "bio"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"photo_path"?: string | null,"sort"?: number,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"tenant_domains": {
                  Row: {
                    "domain": string,"tenant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "domain": string,"tenant_id": string
                  }
                  Update: {
                    "domain"?: string,"tenant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tenant_domains_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"tenant_members": {
                  Row: {
                    "role": Database["public"]['Enums']["member_role"],"tenant_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "role"?: Database["public"]['Enums']["member_role"],"tenant_id": string,"user_id": string
                  }
                  Update: {
                    "role"?: Database["public"]['Enums']["member_role"],"tenant_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tenant_members_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                },"tenants": {
                  Row: {
                    "config": NonNullable<Json>,"created_at": string,"id": string,"is_active": boolean,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "config": NonNullable<Json>,"created_at"?: string,"id"?: string,"is_active"?: boolean,"slug": string
                  }
                  Update: {
                    "config"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"is_active"?: boolean,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"working_hours": {
                  Row: {
                    "closes": string,"id": string,"opens": string,"staff_id": string | null,"tenant_id": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "closes": string,"id"?: string,"opens": string,"staff_id"?: string | null,"tenant_id": string,"weekday": number
                  }
                  Update: {
                    "closes"?: string,"id"?: string,"opens"?: string,"staff_id"?: string | null,"tenant_id"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "working_hours_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "working_hours_tenant_id_fkey"
      columns: ["tenant_id"]
isOneToOne: false
      referencedRelation: "tenants"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "create_day_booking":
{ Args: { "p_email"?: string,"p_name": string,"p_note"?: string,"p_phone": string,"p_service_id": string,"p_slug": string,"p_start_date": string }; Returns: {
              "booking_id": string,"public_token": string
            }[]
                           },
"create_day_booking_from_quote":
{ Args: { "p_start_date": string,"p_token": string }; Returns: {
              "booking_id": string,"booking_token": string
            }[]
                           },
"create_quote_request":
{ Args: { "p_email"?: string,"p_message"?: string,"p_name": string,"p_phone": string,"p_photo_paths"?: (string)[],"p_slug": string,"p_vehicle"?: string }; Returns: string
                           },
"create_slot_booking":
{ Args: { "p_email"?: string,"p_name": string,"p_note"?: string,"p_phone": string,"p_service_id": string,"p_slug": string,"p_staff_id": string,"p_starts_at": string }; Returns: {
              "booking_id": string,"public_token": string
            }[]
                           },
"get_booking_status":
{ Args: { "p_token": string }; Returns: {
              "days": number,"ends_at": string,"service_name": string,"start_date": string,"starts_at": string,"status": Database["public"]['Enums']["booking_status"],"tenant_slug": string
            }[]
                           },
"get_busy_slots":
{ Args: { "p_from": string,"p_slug": string,"p_to": string }; Returns: {
              "ends_at": string,"staff_id": string,"starts_at": string
            }[]
                           },
"get_day_usage":
{ Args: { "p_from": string,"p_slug": string,"p_to": string }; Returns: {
              "day": string,"used": number
            }[]
                           },
"get_quote_offer":
{ Args: { "p_token": string }; Returns: {
              "customer_name": string,"quoted_days": number,"quoted_price": number,"service_name": string,"start_date": string,"status": Database["public"]['Enums']["quote_status"],"tenant_slug": string,"vehicle": string
            }[]
                           },
"insert_day_booking":
{ Args: { "p_customer": string,"p_days": number,"p_note": string,"p_price": number,"p_service_id": string,"p_start_date": string,"p_tenant": string }; Returns: {
              "out_booking_id": string,"out_token": string
            }[]
                           },
"is_open_day":
{ Args: { "p_day": string,"p_tenant": string }; Returns: boolean
                           },
"is_tenant_member":
{ Args: { "p_tenant": string }; Returns: boolean
                           },
"is_tenant_owner":
{ Args: { "p_tenant": string }; Returns: boolean
                           },
"occupied_days":
{ Args: { "p_days": number,"p_start": string,"p_tenant": string }; Returns: string[]
                           },
"storage_tenant":
{ Args: { "p_name": string }; Returns: string
                           },
"tenant_by_slug":
{ Args: { "p_slug": string }; Returns: {
              "config": NonNullable<Json>,
"created_at": string,
"id": string,
"is_active": boolean,
"slug": string
            }
                          SetofOptions: {
        from: "*"
        to: "tenants"
        isOneToOne: true
        isSetofReturn: false
      } },
"tenant_slug_for_domain":
{ Args: { "p_domain": string }; Returns: string
                           },
"tenant_today":
{ Args: { "p_tenant": string }; Returns: string
                           },
"upsert_customer":
{ Args: { "p_email": string,"p_name": string,"p_phone": string,"p_tenant": string }; Returns: string
                           }
          }
          Enums: {
            "assistant_role": "customer"|"assistant"|"owner"|"tool","assistant_status": "ai"|"needs_human"|"closed","booking_status": "pending"|"confirmed"|"waiting_material"|"in_progress"|"ready"|"completed"|"cancelled"|"no_show","member_role": "owner"|"staff","quote_status": "new"|"quoted"|"accepted"|"declined"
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "assistant_role": ["customer", "assistant", "owner", "tool"],"assistant_status": ["ai", "needs_human", "closed"],"booking_status": ["pending", "confirmed", "waiting_material", "in_progress", "ready", "completed", "cancelled", "no_show"],"member_role": ["owner", "staff"],"quote_status": ["new", "quoted", "accepted", "declined"]
          }
        }
} as const
