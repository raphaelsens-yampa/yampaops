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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ac_cron_tokens: {
        Row: {
          created_at: string
          id: string
          label: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label?: string
          token?: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          token?: string
        }
        Relationships: []
      }
      ac_funnel_deal_tasks: {
        Row: {
          ac_deal_id: string
          ac_group_id: string
          ac_stage_id: string | null
          ac_task_id: string
          assignee_id: string | null
          created_at: string
          done_at: string | null
          due_date: string | null
          is_done: boolean
          owner_name: string | null
          task_type: string | null
          task_type_id: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_deal_id: string
          ac_group_id: string
          ac_stage_id?: string | null
          ac_task_id: string
          assignee_id?: string | null
          created_at?: string
          done_at?: string | null
          due_date?: string | null
          is_done?: boolean
          owner_name?: string | null
          task_type?: string | null
          task_type_id?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          ac_deal_id?: string
          ac_group_id?: string
          ac_stage_id?: string | null
          ac_task_id?: string
          assignee_id?: string | null
          created_at?: string
          done_at?: string | null
          due_date?: string | null
          is_done?: boolean
          owner_name?: string | null
          task_type?: string | null
          task_type_id?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ac_funnel_deals: {
        Row: {
          ac_contact_id: string | null
          ac_deal_id: string
          ac_group_id: string
          ac_stage_id: string | null
          closed_at: string | null
          contact_email: string | null
          contact_name: string | null
          created_at: string
          crm_source: string
          currency: string | null
          deal_created_at: string | null
          deal_updated_at: string | null
          first_seen_at: string
          loss_reason: string | null
          owner_id: string | null
          owner_name: string | null
          stage_changed_at: string | null
          status: number
          title: string | null
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          ac_contact_id?: string | null
          ac_deal_id: string
          ac_group_id: string
          ac_stage_id?: string | null
          closed_at?: string | null
          contact_email?: string | null
          contact_name?: string | null
          created_at?: string
          crm_source?: string
          currency?: string | null
          deal_created_at?: string | null
          deal_updated_at?: string | null
          first_seen_at?: string
          loss_reason?: string | null
          owner_id?: string | null
          owner_name?: string | null
          stage_changed_at?: string | null
          status?: number
          title?: string | null
          updated_at?: string
          value?: number
        }
        Update: {
          ac_contact_id?: string | null
          ac_deal_id?: string
          ac_group_id?: string
          ac_stage_id?: string | null
          closed_at?: string | null
          contact_email?: string | null
          contact_name?: string | null
          created_at?: string
          crm_source?: string
          currency?: string | null
          deal_created_at?: string | null
          deal_updated_at?: string | null
          first_seen_at?: string
          loss_reason?: string | null
          owner_id?: string | null
          owner_name?: string | null
          stage_changed_at?: string | null
          status?: number
          title?: string | null
          updated_at?: string
          value?: number
        }
        Relationships: []
      }
      ac_funnel_stage_events: {
        Row: {
          ac_deal_id: string
          ac_group_id: string
          contact_email: string | null
          created_at: string
          deal_value: number
          event_type: string
          from_stage_id: string
          from_status: number | null
          id: string
          occurred_at: string
          owner_name: string | null
          source: string
          to_stage_id: string
          to_status: number | null
        }
        ComputedFields: never
        Insert: {
          ac_deal_id: string
          ac_group_id: string
          contact_email?: string | null
          created_at?: string
          deal_value?: number
          event_type?: string
          from_stage_id?: string
          from_status?: number | null
          id?: string
          occurred_at?: string
          owner_name?: string | null
          source?: string
          to_stage_id?: string
          to_status?: number | null
        }
        Update: {
          ac_deal_id?: string
          ac_group_id?: string
          contact_email?: string | null
          created_at?: string
          deal_value?: number
          event_type?: string
          from_stage_id?: string
          from_status?: number | null
          id?: string
          occurred_at?: string
          owner_name?: string | null
          source?: string
          to_stage_id?: string
          to_status?: number | null
        }
        Relationships: []
      }
      ac_funnel_stages: {
        Row: {
          ac_group_id: string
          ac_stage_id: string
          color: string | null
          created_at: string
          position: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_group_id: string
          ac_stage_id: string
          color?: string | null
          created_at?: string
          position?: number
          title: string
          updated_at?: string
        }
        Update: {
          ac_group_id?: string
          ac_stage_id?: string
          color?: string | null
          created_at?: string
          position?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      ac_funnels: {
        Row: {
          ac_group_id: string
          connected_at: string | null
          created_at: string
          crm_source: string
          deals_count: number
          is_connected: boolean
          last_sync_at: string | null
          last_webhook_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_group_id: string
          connected_at?: string | null
          created_at?: string
          crm_source?: string
          deals_count?: number
          is_connected?: boolean
          last_sync_at?: string | null
          last_webhook_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          ac_group_id?: string
          connected_at?: string | null
          created_at?: string
          crm_source?: string
          deals_count?: number
          is_connected?: boolean
          last_sync_at?: string | null
          last_webhook_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      ac_owner_seller_map: {
        Row: {
          ac_group_id: string
          created_at: string
          id: string
          owner_name: string
          seller_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_group_id: string
          created_at?: string
          id?: string
          owner_name: string
          seller_id: string
          updated_at?: string
        }
        Update: {
          ac_group_id?: string
          created_at?: string
          id?: string
          owner_name?: string
          seller_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      ac_pipeline_selection: {
        Row: {
          ac_pipeline_id: string
          ac_pipeline_title: string
          created_at: string
          deals_count: number | null
          is_selected: boolean
          last_synced_at: string | null
          local_pipeline_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_pipeline_id: string
          ac_pipeline_title: string
          created_at?: string
          deals_count?: number | null
          is_selected?: boolean
          last_synced_at?: string | null
          local_pipeline_id?: string | null
          updated_at?: string
        }
        Update: {
          ac_pipeline_id?: string
          ac_pipeline_title?: string
          created_at?: string
          deals_count?: number | null
          is_selected?: boolean
          last_synced_at?: string | null
          local_pipeline_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ac_stage_move_config: {
        Row: {
          ac_group_id: string
          created_at: string
          from_stage_id: string
          id: string
          metric_key: string
          start_date: string
          to_stage_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_group_id: string
          created_at?: string
          from_stage_id: string
          id?: string
          metric_key?: string
          start_date?: string
          to_stage_id: string
          updated_at?: string
        }
        Update: {
          ac_group_id?: string
          created_at?: string
          from_stage_id?: string
          id?: string
          metric_key?: string
          start_date?: string
          to_stage_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      access_levels: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_system: boolean
          name: string
          permissions: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          name: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          name?: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      activities: {
        Row: {
          ac_id: string | null
          chatwoot_conversation_id: number | null
          chatwoot_message_id: number | null
          created_at: string
          id: string
          lead_id: string
          notes: string | null
          opportunity_id: string | null
          result: string | null
          scheduled_at: string | null
          type: Database["public"]["Enums"]["activity_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ac_id?: string | null
          chatwoot_conversation_id?: number | null
          chatwoot_message_id?: number | null
          created_at?: string
          id?: string
          lead_id: string
          notes?: string | null
          opportunity_id?: string | null
          result?: string | null
          scheduled_at?: string | null
          type: Database["public"]["Enums"]["activity_type"]
          user_id: string
        }
        Update: {
          ac_id?: string | null
          chatwoot_conversation_id?: number | null
          chatwoot_message_id?: number | null
          created_at?: string
          id?: string
          lead_id?: string
          notes?: string | null
          opportunity_id?: string | null
          result?: string | null
          scheduled_at?: string | null
          type?: Database["public"]["Enums"]["activity_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_cohort_contacts: {
        Row: {
          activated_at: string | null
          campaign_id: string
          created_at: string
          created_by: string | null
          email: string
          email_norm: string
          id: string
          name: string | null
          offer: string | null
          phone: string | null
          source_import_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          campaign_id: string
          created_at?: string
          created_by?: string | null
          email: string
          email_norm: string
          id?: string
          name?: string | null
          offer?: string | null
          phone?: string | null
          source_import_id?: string | null
          updated_at?: string
        }
        Update: {
          activated_at?: string | null
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          email?: string
          email_norm?: string
          id?: string
          name?: string | null
          offer?: string | null
          phone?: string | null
          source_import_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_cohort_contacts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaign_history"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_cohort_contacts_source_import_id_fkey"
            columns: ["source_import_id"]
            isOneToOne: false
            referencedRelation: "campaign_cohort_imports"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_cohort_imports: {
        Row: {
          campaign_id: string
          created_at: string
          created_by: string | null
          file_name: string | null
          id: string
          skipped_rows: number
          total_rows: number
          updated_at: string
          valid_rows: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          created_by?: string | null
          file_name?: string | null
          id?: string
          skipped_rows?: number
          total_rows?: number
          updated_at?: string
          valid_rows?: number
        }
        Update: {
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          file_name?: string | null
          id?: string
          skipped_rows?: number
          total_rows?: number
          updated_at?: string
          valid_rows?: number
        }
        Relationships: [
          {
            foreignKeyName: "campaign_cohort_imports_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaign_history"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_cohort_mrr_overrides: {
        Row: {
          campaign_id: string
          contact_id: string
          created_at: string
          created_by: string | null
          id: string
          mrr: number
          note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          contact_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          mrr: number
          note?: string | null
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          contact_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          mrr?: number
          note?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_cohort_mrr_overrides_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaign_history"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_cohort_mrr_overrides_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "campaign_cohort_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_cohort_results: {
        Row: {
          campaign_id: string
          canceled_at: string | null
          churn_source: string | null
          churn_type: string | null
          computed_at: string
          contact_id: string
          created_at: string
          email_norm: string
          id: string
          mrr: number
          offer_name: string | null
          origem_cliente: string | null
          plan_name: string | null
          snapshot_date: string | null
          source: string | null
          started_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          canceled_at?: string | null
          churn_source?: string | null
          churn_type?: string | null
          computed_at?: string
          contact_id: string
          created_at?: string
          email_norm: string
          id?: string
          mrr?: number
          offer_name?: string | null
          origem_cliente?: string | null
          plan_name?: string | null
          snapshot_date?: string | null
          source?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          canceled_at?: string | null
          churn_source?: string | null
          churn_type?: string | null
          computed_at?: string
          contact_id?: string
          created_at?: string
          email_norm?: string
          id?: string
          mrr?: number
          offer_name?: string | null
          origem_cliente?: string | null
          plan_name?: string | null
          snapshot_date?: string | null
          source?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_cohort_results_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaign_history"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_cohort_results_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "campaign_cohort_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_history: {
        Row: {
          channel: string | null
          created_at: string
          created_by: string | null
          downsell_offer: string | null
          end_date: string | null
          id: string
          main_offer: string | null
          name: string
          notes: string | null
          owner_id: string | null
          ref_month: string | null
          start_date: string | null
          theme: string | null
          updated_at: string
          workshop_duration: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string
          created_by?: string | null
          downsell_offer?: string | null
          end_date?: string | null
          id?: string
          main_offer?: string | null
          name: string
          notes?: string | null
          owner_id?: string | null
          ref_month?: string | null
          start_date?: string | null
          theme?: string | null
          updated_at?: string
          workshop_duration?: string | null
        }
        Update: {
          channel?: string | null
          created_at?: string
          created_by?: string | null
          downsell_offer?: string | null
          end_date?: string | null
          id?: string
          main_offer?: string | null
          name?: string
          notes?: string | null
          owner_id?: string | null
          ref_month?: string | null
          start_date?: string | null
          theme?: string | null
          updated_at?: string
          workshop_duration?: string | null
        }
        Relationships: []
      }
      campaign_history_audit: {
        Row: {
          campaign_id: string
          change_type: string
          changed_by: string | null
          changes: NonNullable<Json>
          created_at: string
          id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          change_type: string
          changed_by?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          id?: string
          reason: string
        }
        Update: {
          campaign_id?: string
          change_type?: string
          changed_by?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_history_audit_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaign_history"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_history_metrics: {
        Row: {
          created_at: string
          direction: string
          id: string
          is_active: boolean
          is_funnel: boolean
          label: string
          position: number
          section: string | null
          slug: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direction?: string
          id?: string
          is_active?: boolean
          is_funnel?: boolean
          label: string
          position?: number
          section?: string | null
          slug: string
          unit?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          direction?: string
          id?: string
          is_active?: boolean
          is_funnel?: boolean
          label?: string
          position?: number
          section?: string | null
          slug?: string
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      campaign_history_values: {
        Row: {
          actual_value: number | null
          campaign_id: string
          created_at: string
          funnel_actual_pct: number | null
          funnel_target_pct: number | null
          id: string
          metric_id: string
          target_value: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_value?: number | null
          campaign_id: string
          created_at?: string
          funnel_actual_pct?: number | null
          funnel_target_pct?: number | null
          id?: string
          metric_id: string
          target_value?: number | null
          updated_at?: string
        }
        Update: {
          actual_value?: number | null
          campaign_id?: string
          created_at?: string
          funnel_actual_pct?: number | null
          funnel_target_pct?: number | null
          id?: string
          metric_id?: string
          target_value?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_history_values_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaign_history"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_history_values_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "campaign_history_metrics"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_month_projections: {
        Row: {
          mrr: number | null
          qty: number | null
          updated_at: string
          updated_by: string | null
          year_month: string
        }
        ComputedFields: never
        Insert: {
          mrr?: number | null
          qty?: number | null
          updated_at?: string
          updated_by?: string | null
          year_month: string
        }
        Update: {
          mrr?: number | null
          qty?: number | null
          updated_at?: string
          updated_by?: string | null
          year_month?: string
        }
        Relationships: []
      }
      campaign_plan_scenarios: {
        Row: {
          base_campaign_ids: string[]
          created_at: string
          created_by: string | null
          goal_type: string
          goal_value: number | null
          id: string
          investment: number | null
          linked_campaign_id: string | null
          name: string
          notes: string | null
          results: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          base_campaign_ids?: string[]
          created_at?: string
          created_by?: string | null
          goal_type: string
          goal_value?: number | null
          id?: string
          investment?: number | null
          linked_campaign_id?: string | null
          name: string
          notes?: string | null
          results?: NonNullable<Json>
        }
        Update: {
          base_campaign_ids?: string[]
          created_at?: string
          created_by?: string | null
          goal_type?: string
          goal_value?: number | null
          id?: string
          investment?: number | null
          linked_campaign_id?: string | null
          name?: string
          notes?: string | null
          results?: NonNullable<Json>
        }
        Relationships: []
      }
      campaign_projections: {
        Row: {
          end_date: string
          id: string
          mrr: number | null
          name: string
          qty: number | null
          start_date: string
          updated_at: string
          updated_by: string | null
          year_month: string
        }
        ComputedFields: never
        Insert: {
          end_date: string
          id?: string
          mrr?: number | null
          name?: string
          qty?: number | null
          start_date: string
          updated_at?: string
          updated_by?: string | null
          year_month: string
        }
        Update: {
          end_date?: string
          id?: string
          mrr?: number | null
          name?: string
          qty?: number | null
          start_date?: string
          updated_at?: string
          updated_by?: string | null
          year_month?: string
        }
        Relationships: []
      }
      chatwoot_ac_note_links: {
        Row: {
          ac_contact_id: string
          ac_note_id: string
          chatwoot_conversation_id: number
          created_at: string
          id: string
          last_synced_at: string
          match_method: string
          match_value: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_contact_id: string
          ac_note_id: string
          chatwoot_conversation_id: number
          created_at?: string
          id?: string
          last_synced_at?: string
          match_method: string
          match_value?: string | null
          updated_at?: string
        }
        Update: {
          ac_contact_id?: string
          ac_note_id?: string
          chatwoot_conversation_id?: number
          created_at?: string
          id?: string
          last_synced_at?: string
          match_method?: string
          match_value?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      chatwoot_audit_alerts: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          alert_type: string
          created_at: string
          id: string
          message: string
          metadata: NonNullable<Json>
          severity: string
          target_email: string | null
          target_inbox: string | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type: string
          created_at?: string
          id?: string
          message: string
          metadata?: NonNullable<Json>
          severity?: string
          target_email?: string | null
          target_inbox?: string | null
          target_user_id?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type?: string
          created_at?: string
          id?: string
          message?: string
          metadata?: NonNullable<Json>
          severity?: string
          target_email?: string | null
          target_inbox?: string | null
          target_user_id?: string | null
        }
        Relationships: []
      }
      chatwoot_audit_golden_set: {
        Row: {
          conversation_id: number
          created_at: string
          created_by: string | null
          expected_flags: NonNullable<Json>
          expected_overall_score: number | null
          expected_severity: string
          id: string
          notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: number
          created_at?: string
          created_by?: string | null
          expected_flags?: NonNullable<Json>
          expected_overall_score?: number | null
          expected_severity: string
          id?: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          conversation_id?: number
          created_at?: string
          created_by?: string | null
          expected_flags?: NonNullable<Json>
          expected_overall_score?: number | null
          expected_severity?: string
          id?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      chatwoot_audit_reports: {
        Row: {
          created_at: string
          id: string
          payload: NonNullable<Json>
          period_end: string | null
          period_start: string | null
          report_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          period_end?: string | null
          period_start?: string | null
          report_type: string
        }
        Update: {
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          period_end?: string | null
          period_start?: string | null
          report_type?: string
        }
        Relationships: []
      }
      chatwoot_audit_rubric_versions: {
        Row: {
          ai_model: string | null
          churn_signal_types: NonNullable<Json>
          created_at: string
          created_by: string | null
          custom_instructions: string | null
          id: string
          notes: string | null
          playbook_items: NonNullable<Json>
          playbook_markdown: string | null
          scoring_rubric: string | null
          tone_categories: NonNullable<Json>
          version_label: string | null
        }
        ComputedFields: never
        Insert: {
          ai_model?: string | null
          churn_signal_types?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          custom_instructions?: string | null
          id?: string
          notes?: string | null
          playbook_items?: NonNullable<Json>
          playbook_markdown?: string | null
          scoring_rubric?: string | null
          tone_categories?: NonNullable<Json>
          version_label?: string | null
        }
        Update: {
          ai_model?: string | null
          churn_signal_types?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          custom_instructions?: string | null
          id?: string
          notes?: string | null
          playbook_items?: NonNullable<Json>
          playbook_markdown?: string | null
          scoring_rubric?: string | null
          tone_categories?: NonNullable<Json>
          version_label?: string | null
        }
        Relationships: []
      }
      chatwoot_audit_runs: {
        Row: {
          analyzed: number
          created_at: string
          error_message: string | null
          failed: number
          finished_at: string | null
          id: string
          period_end: string | null
          period_start: string | null
          started_at: string
          status: string
          total_conversations: number
          triggered_by: string | null
        }
        ComputedFields: never
        Insert: {
          analyzed?: number
          created_at?: string
          error_message?: string | null
          failed?: number
          finished_at?: string | null
          id?: string
          period_end?: string | null
          period_start?: string | null
          started_at?: string
          status?: string
          total_conversations?: number
          triggered_by?: string | null
        }
        Update: {
          analyzed?: number
          created_at?: string
          error_message?: string | null
          failed?: number
          finished_at?: string | null
          id?: string
          period_end?: string | null
          period_start?: string | null
          started_at?: string
          status?: string
          total_conversations?: number
          triggered_by?: string | null
        }
        Relationships: []
      }
      chatwoot_audit_settings: {
        Row: {
          ai_model: string
          attention_threshold: number
          churn_signal_types: NonNullable<Json>
          competitor_keywords: string[]
          created_at: string
          critical_threshold: number
          custom_instructions: string | null
          daily_audit_cap: number | null
          human_review_new_seller_days: number
          human_review_new_seller_percent: number
          human_review_percent_per_seller: number
          id: string
          low_confidence_threshold: number
          must_audit_critical: boolean
          must_audit_lost: boolean
          must_audit_sla_breach: boolean
          must_review_critical: boolean
          must_review_lost: boolean
          must_review_low_confidence: boolean
          must_review_sla_breach: boolean
          playbook_items: NonNullable<Json>
          playbook_markdown: string | null
          product_knowledge_base: string | null
          profanity_keywords: string[]
          sampling_enabled: boolean
          sampling_new_seller_days: number
          sampling_new_seller_percent: number
          sampling_percent_per_seller: number
          scoring_rubric: string | null
          sla_breach_seconds: number
          system_message_patterns: string[]
          tone_categories: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_model?: string
          attention_threshold?: number
          churn_signal_types?: NonNullable<Json>
          competitor_keywords?: string[]
          created_at?: string
          critical_threshold?: number
          custom_instructions?: string | null
          daily_audit_cap?: number | null
          human_review_new_seller_days?: number
          human_review_new_seller_percent?: number
          human_review_percent_per_seller?: number
          id?: string
          low_confidence_threshold?: number
          must_audit_critical?: boolean
          must_audit_lost?: boolean
          must_audit_sla_breach?: boolean
          must_review_critical?: boolean
          must_review_lost?: boolean
          must_review_low_confidence?: boolean
          must_review_sla_breach?: boolean
          playbook_items?: NonNullable<Json>
          playbook_markdown?: string | null
          product_knowledge_base?: string | null
          profanity_keywords?: string[]
          sampling_enabled?: boolean
          sampling_new_seller_days?: number
          sampling_new_seller_percent?: number
          sampling_percent_per_seller?: number
          scoring_rubric?: string | null
          sla_breach_seconds?: number
          system_message_patterns?: string[]
          tone_categories?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          ai_model?: string
          attention_threshold?: number
          churn_signal_types?: NonNullable<Json>
          competitor_keywords?: string[]
          created_at?: string
          critical_threshold?: number
          custom_instructions?: string | null
          daily_audit_cap?: number | null
          human_review_new_seller_days?: number
          human_review_new_seller_percent?: number
          human_review_percent_per_seller?: number
          id?: string
          low_confidence_threshold?: number
          must_audit_critical?: boolean
          must_audit_lost?: boolean
          must_audit_sla_breach?: boolean
          must_review_critical?: boolean
          must_review_lost?: boolean
          must_review_low_confidence?: boolean
          must_review_sla_breach?: boolean
          playbook_items?: NonNullable<Json>
          playbook_markdown?: string | null
          product_knowledge_base?: string | null
          profanity_keywords?: string[]
          sampling_enabled?: boolean
          sampling_new_seller_days?: number
          sampling_new_seller_percent?: number
          sampling_percent_per_seller?: number
          scoring_rubric?: string | null
          sla_breach_seconds?: number
          system_message_patterns?: string[]
          tone_categories?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      chatwoot_contact_match_log: {
        Row: {
          chatwoot_contact_id: number
          confidence: number | null
          created_at: string
          id: string
          matched_contact_id: string | null
          matched_opportunity_id: string | null
          method: string
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          chatwoot_contact_id: number
          confidence?: number | null
          created_at?: string
          id?: string
          matched_contact_id?: string | null
          matched_opportunity_id?: string | null
          method: string
          notes?: string | null
        }
        Update: {
          chatwoot_contact_id?: number
          confidence?: number | null
          created_at?: string
          id?: string
          matched_contact_id?: string | null
          matched_opportunity_id?: string | null
          method?: string
          notes?: string | null
        }
        Relationships: []
      }
      chatwoot_contacts: {
        Row: {
          additional_attributes: NonNullable<Json>
          additional_emails: string[]
          additional_phones: string[]
          chatwoot_account_id: number | null
          chatwoot_contact_id: number
          city: string | null
          company_name: string | null
          conversations_count: number
          country_code: string | null
          created_at: string
          created_at_chatwoot: string | null
          custom_attributes: NonNullable<Json>
          email: string | null
          id: string
          identifier: string | null
          inbox_ids: number[]
          last_activity_at: string | null
          match_method: string | null
          matched_at: string | null
          matched_contact_id: string | null
          name: string | null
          phone_digits: string | null
          phone_e164: string | null
          raw: NonNullable<Json>
          synced_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_attributes?: NonNullable<Json>
          additional_emails?: string[]
          additional_phones?: string[]
          chatwoot_account_id?: number | null
          chatwoot_contact_id: number
          city?: string | null
          company_name?: string | null
          conversations_count?: number
          country_code?: string | null
          created_at?: string
          created_at_chatwoot?: string | null
          custom_attributes?: NonNullable<Json>
          email?: string | null
          id?: string
          identifier?: string | null
          inbox_ids?: number[]
          last_activity_at?: string | null
          match_method?: string | null
          matched_at?: string | null
          matched_contact_id?: string | null
          name?: string | null
          phone_digits?: string | null
          phone_e164?: string | null
          raw?: NonNullable<Json>
          synced_at?: string
          updated_at?: string
        }
        Update: {
          additional_attributes?: NonNullable<Json>
          additional_emails?: string[]
          additional_phones?: string[]
          chatwoot_account_id?: number | null
          chatwoot_contact_id?: number
          city?: string | null
          company_name?: string | null
          conversations_count?: number
          country_code?: string | null
          created_at?: string
          created_at_chatwoot?: string | null
          custom_attributes?: NonNullable<Json>
          email?: string | null
          id?: string
          identifier?: string | null
          inbox_ids?: number[]
          last_activity_at?: string | null
          match_method?: string | null
          matched_at?: string | null
          matched_contact_id?: string | null
          name?: string | null
          phone_digits?: string | null
          phone_e164?: string | null
          raw?: NonNullable<Json>
          synced_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      chatwoot_conversation_audits: {
        Row: {
          ai_confidence: number | null
          analyzed_at: string
          assignee_email: string | null
          assignee_id: number | null
          assignee_name: string | null
          churn_risk_score: number
          churn_signals: NonNullable<Json>
          competitor_mentions: NonNullable<Json>
          compliance_flags: Json | null
          conversation_id: number
          conversation_resolved_at: string | null
          created_at: string
          human_notes: string | null
          human_overall_score: number | null
          human_reviewed_at: string | null
          human_reviewed_by: string | null
          human_severity: string | null
          id: string
          inbox_name: string | null
          message_count: number
          missed_opportunities: Json | null
          model_used: string | null
          overall_score: number
          override_reason: string | null
          playbook_checks: NonNullable<Json>
          playbook_score: number
          review_notes: string | null
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          rubric_version_id: string | null
          run_id: string | null
          seller_seen_at: string | null
          sentiment_arc: Json | null
          severity: string
          sla_compliance: Json | null
          summary: string | null
          team_name: string | null
          technical_accuracy: Json | null
          tone_flags: NonNullable<Json>
          tone_score: number
          transcript_hash: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_confidence?: number | null
          analyzed_at?: string
          assignee_email?: string | null
          assignee_id?: number | null
          assignee_name?: string | null
          churn_risk_score?: number
          churn_signals?: NonNullable<Json>
          competitor_mentions?: NonNullable<Json>
          compliance_flags?: Json | null
          conversation_id: number
          conversation_resolved_at?: string | null
          created_at?: string
          human_notes?: string | null
          human_overall_score?: number | null
          human_reviewed_at?: string | null
          human_reviewed_by?: string | null
          human_severity?: string | null
          id?: string
          inbox_name?: string | null
          message_count?: number
          missed_opportunities?: Json | null
          model_used?: string | null
          overall_score?: number
          override_reason?: string | null
          playbook_checks?: NonNullable<Json>
          playbook_score?: number
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          rubric_version_id?: string | null
          run_id?: string | null
          seller_seen_at?: string | null
          sentiment_arc?: Json | null
          severity?: string
          sla_compliance?: Json | null
          summary?: string | null
          team_name?: string | null
          technical_accuracy?: Json | null
          tone_flags?: NonNullable<Json>
          tone_score?: number
          transcript_hash?: string | null
          updated_at?: string
        }
        Update: {
          ai_confidence?: number | null
          analyzed_at?: string
          assignee_email?: string | null
          assignee_id?: number | null
          assignee_name?: string | null
          churn_risk_score?: number
          churn_signals?: NonNullable<Json>
          competitor_mentions?: NonNullable<Json>
          compliance_flags?: Json | null
          conversation_id?: number
          conversation_resolved_at?: string | null
          created_at?: string
          human_notes?: string | null
          human_overall_score?: number | null
          human_reviewed_at?: string | null
          human_reviewed_by?: string | null
          human_severity?: string | null
          id?: string
          inbox_name?: string | null
          message_count?: number
          missed_opportunities?: Json | null
          model_used?: string | null
          overall_score?: number
          override_reason?: string | null
          playbook_checks?: NonNullable<Json>
          playbook_score?: number
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          rubric_version_id?: string | null
          run_id?: string | null
          seller_seen_at?: string | null
          sentiment_arc?: Json | null
          severity?: string
          sla_compliance?: Json | null
          summary?: string | null
          team_name?: string | null
          technical_accuracy?: Json | null
          tone_flags?: NonNullable<Json>
          tone_score?: number
          transcript_hash?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chatwoot_conversation_audits_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "chatwoot_audit_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      chatwoot_conversation_themes: {
        Row: {
          analyzed_at: string
          assignee_email: string | null
          assignee_name: string | null
          client_message_count: number
          content_hash: string | null
          conversation_id: number
          created_at: string
          day_sp: string | null
          id: string
          inbox_name: string | null
          keywords: string[]
          main_pain: string | null
          model_used: string | null
          primary_theme: string | null
          primary_theme_canonical: string | null
          run_id: string | null
          sentiment: string | null
          summary: string | null
          themes: NonNullable<Json>
          updated_at: string
          urgency: string | null
        }
        ComputedFields: never
        Insert: {
          analyzed_at?: string
          assignee_email?: string | null
          assignee_name?: string | null
          client_message_count?: number
          content_hash?: string | null
          conversation_id: number
          created_at?: string
          day_sp?: string | null
          id?: string
          inbox_name?: string | null
          keywords?: string[]
          main_pain?: string | null
          model_used?: string | null
          primary_theme?: string | null
          primary_theme_canonical?: string | null
          run_id?: string | null
          sentiment?: string | null
          summary?: string | null
          themes?: NonNullable<Json>
          updated_at?: string
          urgency?: string | null
        }
        Update: {
          analyzed_at?: string
          assignee_email?: string | null
          assignee_name?: string | null
          client_message_count?: number
          content_hash?: string | null
          conversation_id?: number
          created_at?: string
          day_sp?: string | null
          id?: string
          inbox_name?: string | null
          keywords?: string[]
          main_pain?: string | null
          model_used?: string | null
          primary_theme?: string | null
          primary_theme_canonical?: string | null
          run_id?: string | null
          sentiment?: string | null
          summary?: string | null
          themes?: NonNullable<Json>
          updated_at?: string
          urgency?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chatwoot_conversation_themes_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "chatwoot_voice_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      chatwoot_conversations: {
        Row: {
          assignee_email: string | null
          assignee_id: number | null
          assignee_name: string | null
          chatwoot_account_id: number
          chatwoot_contact_id: number | null
          chatwoot_conversation_id: number
          chatwoot_inbox_id: number | null
          contact_email: string | null
          contact_id: string | null
          contact_name: string | null
          contact_phone: string | null
          conversation_closed_at: string | null
          created_at: string
          first_contact_message_at: string | null
          first_response_at: string | null
          inbox_name: string | null
          labels: string[]
          last_message_at: string | null
          opened_at: string | null
          opportunity_id: string | null
          status: string
          tabulacao_atendimento: string | null
          team_id: number | null
          team_name: string | null
          tm1r_seconds: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee_email?: string | null
          assignee_id?: number | null
          assignee_name?: string | null
          chatwoot_account_id: number
          chatwoot_contact_id?: number | null
          chatwoot_conversation_id: number
          chatwoot_inbox_id?: number | null
          contact_email?: string | null
          contact_id?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          conversation_closed_at?: string | null
          created_at?: string
          first_contact_message_at?: string | null
          first_response_at?: string | null
          inbox_name?: string | null
          labels?: string[]
          last_message_at?: string | null
          opened_at?: string | null
          opportunity_id?: string | null
          status?: string
          tabulacao_atendimento?: string | null
          team_id?: number | null
          team_name?: string | null
          tm1r_seconds?: never
          updated_at?: string
        }
        Update: {
          assignee_email?: string | null
          assignee_id?: number | null
          assignee_name?: string | null
          chatwoot_account_id?: number
          chatwoot_contact_id?: number | null
          chatwoot_conversation_id?: number
          chatwoot_inbox_id?: number | null
          contact_email?: string | null
          contact_id?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          conversation_closed_at?: string | null
          created_at?: string
          first_contact_message_at?: string | null
          first_response_at?: string | null
          inbox_name?: string | null
          labels?: string[]
          last_message_at?: string | null
          opened_at?: string | null
          opportunity_id?: string | null
          status?: string
          tabulacao_atendimento?: string | null
          team_id?: number | null
          team_name?: string | null
          tm1r_seconds?: never
          updated_at?: string
        }
        Relationships: []
      }
      chatwoot_csat_responses: {
        Row: {
          assignee_email: string | null
          assignee_name: string | null
          chatwoot_account_id: number | null
          chatwoot_conversation_id: number
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          csat_id: number | null
          feedback_message: string | null
          id: string
          inbox_name: string | null
          rating: number | null
          responded_at: string | null
          team_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee_email?: string | null
          assignee_name?: string | null
          chatwoot_account_id?: number | null
          chatwoot_conversation_id: number
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          csat_id?: number | null
          feedback_message?: string | null
          id?: string
          inbox_name?: string | null
          rating?: number | null
          responded_at?: string | null
          team_name?: string | null
          updated_at?: string
        }
        Update: {
          assignee_email?: string | null
          assignee_name?: string | null
          chatwoot_account_id?: number | null
          chatwoot_conversation_id?: number
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          csat_id?: number | null
          feedback_message?: string | null
          id?: string
          inbox_name?: string | null
          rating?: number | null
          responded_at?: string | null
          team_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      chatwoot_messages: {
        Row: {
          chatwoot_account_id: number | null
          chatwoot_conversation_id: number
          chatwoot_inbox_id: number | null
          chatwoot_message_id: number
          content_preview: string | null
          created_at: string
          id: string
          inbox_name: string | null
          is_private: boolean
          message_created_at: string
          message_type: number | null
          sender_email: string | null
          sender_id: number | null
          sender_name: string | null
          sender_type: string
        }
        ComputedFields: never
        Insert: {
          chatwoot_account_id?: number | null
          chatwoot_conversation_id: number
          chatwoot_inbox_id?: number | null
          chatwoot_message_id: number
          content_preview?: string | null
          created_at?: string
          id?: string
          inbox_name?: string | null
          is_private?: boolean
          message_created_at: string
          message_type?: number | null
          sender_email?: string | null
          sender_id?: number | null
          sender_name?: string | null
          sender_type: string
        }
        Update: {
          chatwoot_account_id?: number | null
          chatwoot_conversation_id?: number
          chatwoot_inbox_id?: number | null
          chatwoot_message_id?: number
          content_preview?: string | null
          created_at?: string
          id?: string
          inbox_name?: string | null
          is_private?: boolean
          message_created_at?: string
          message_type?: number | null
          sender_email?: string | null
          sender_id?: number | null
          sender_name?: string | null
          sender_type?: string
        }
        Relationships: []
      }
      chatwoot_theme_catalog: {
        Row: {
          canonical_name: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          synonyms: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canonical_name: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          synonyms?: string[]
          updated_at?: string
        }
        Update: {
          canonical_name?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          synonyms?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      chatwoot_voice_runs: {
        Row: {
          cancel_requested: boolean
          created_at: string
          failed: number
          finished_at: string | null
          id: string
          kind: string
          lock_expires_at: string | null
          message: string | null
          paused_reason: string | null
          period_end: string | null
          period_start: string | null
          processed: number
          skipped: number
          started_at: string
          status: string
          total_conversations: number
          triggered_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancel_requested?: boolean
          created_at?: string
          failed?: number
          finished_at?: string | null
          id?: string
          kind?: string
          lock_expires_at?: string | null
          message?: string | null
          paused_reason?: string | null
          period_end?: string | null
          period_start?: string | null
          processed?: number
          skipped?: number
          started_at?: string
          status?: string
          total_conversations?: number
          triggered_by?: string | null
          updated_at?: string
        }
        Update: {
          cancel_requested?: boolean
          created_at?: string
          failed?: number
          finished_at?: string | null
          id?: string
          kind?: string
          lock_expires_at?: string | null
          message?: string | null
          paused_reason?: string | null
          period_end?: string | null
          period_start?: string | null
          processed?: number
          skipped?: number
          started_at?: string
          status?: string
          total_conversations?: number
          triggered_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      churn_ai_insights: {
        Row: {
          generated_at: string
          generated_by: string | null
          id: string
          insights: NonNullable<Json>
          period_from: string | null
          period_to: string | null
          scope: string
        }
        ComputedFields: never
        Insert: {
          generated_at?: string
          generated_by?: string | null
          id?: string
          insights?: NonNullable<Json>
          period_from?: string | null
          period_to?: string | null
          scope?: string
        }
        Update: {
          generated_at?: string
          generated_by?: string | null
          id?: string
          insights?: NonNullable<Json>
          period_from?: string | null
          period_to?: string | null
          scope?: string
        }
        Relationships: []
      }
      commercial_annual_plans: {
        Row: {
          settings: NonNullable<Json>
          target_mrr: number
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          settings?: NonNullable<Json>
          target_mrr: number
          updated_at?: string
          year: number
        }
        Update: {
          settings?: NonNullable<Json>
          target_mrr?: number
          updated_at?: string
          year?: number
        }
        Relationships: []
      }
      commercial_plan_months: {
        Row: {
          created_at: string
          id: string
          is_locked: boolean
          notes: string | null
          target_ativos: number | null
          target_churn_mrr: number | null
          target_deals: number | null
          target_new_mrr: number | null
          target_upsell_mrr: number | null
          updated_at: string
          year_month: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_locked?: boolean
          notes?: string | null
          target_ativos?: number | null
          target_churn_mrr?: number | null
          target_deals?: number | null
          target_new_mrr?: number | null
          target_upsell_mrr?: number | null
          updated_at?: string
          year_month: string
        }
        Update: {
          created_at?: string
          id?: string
          is_locked?: boolean
          notes?: string | null
          target_ativos?: number | null
          target_churn_mrr?: number | null
          target_deals?: number | null
          target_new_mrr?: number | null
          target_upsell_mrr?: number | null
          updated_at?: string
          year_month?: string
        }
        Relationships: []
      }
      commercial_plan_quotas: {
        Row: {
          created_at: string
          id: string
          is_manual: boolean
          notes: string | null
          quota_deals: number
          quota_new_mrr: number
          seller_id: string
          updated_at: string
          weight: number
          year_month: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_manual?: boolean
          notes?: string | null
          quota_deals?: number
          quota_new_mrr?: number
          seller_id: string
          updated_at?: string
          weight?: number
          year_month: string
        }
        Update: {
          created_at?: string
          id?: string
          is_manual?: boolean
          notes?: string | null
          quota_deals?: number
          quota_new_mrr?: number
          seller_id?: string
          updated_at?: string
          weight?: number
          year_month?: string
        }
        Relationships: []
      }
      commission_clawbacks: {
        Row: {
          canceled_at: string
          churn_ref: string | null
          churn_source: string
          clawback_amount: number
          conversion_id: string
          created_at: string
          customer_email: string | null
          forgiven_at: string | null
          forgiven_by: string | null
          forgiven_reason: string | null
          id: string
          months_since_sale: number
          original_amount: number
          payment_month: string
          sale_month: string | null
          seller_user_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canceled_at: string
          churn_ref?: string | null
          churn_source?: string
          clawback_amount?: number
          conversion_id: string
          created_at?: string
          customer_email?: string | null
          forgiven_at?: string | null
          forgiven_by?: string | null
          forgiven_reason?: string | null
          id?: string
          months_since_sale?: number
          original_amount?: number
          payment_month: string
          sale_month?: string | null
          seller_user_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          canceled_at?: string
          churn_ref?: string | null
          churn_source?: string
          clawback_amount?: number
          conversion_id?: string
          created_at?: string
          customer_email?: string | null
          forgiven_at?: string | null
          forgiven_by?: string | null
          forgiven_reason?: string | null
          id?: string
          months_since_sale?: number
          original_amount?: number
          payment_month?: string
          sale_month?: string | null
          seller_user_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_clawbacks_conversion_id_fkey"
            columns: ["conversion_id"]
            isOneToOne: true
            referencedRelation: "commission_conversions"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_closings: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          created_at: string
          id: string
          notes: string | null
          paid_at: string | null
          payment_month: string
          status: string
          total_clawback: number
          total_commission: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_month: string
          status?: string
          total_clawback?: number
          total_commission?: number
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_month?: string
          status?: string
          total_clawback?: number
          total_commission?: number
          updated_at?: string
        }
        Relationships: []
      }
      commission_conversion_edits: {
        Row: {
          action: string
          conversion_id: string
          diff: NonNullable<Json>
          edited_at: string
          edited_by: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action?: string
          conversion_id: string
          diff?: NonNullable<Json>
          edited_at?: string
          edited_by?: string | null
          id?: string
        }
        Update: {
          action?: string
          conversion_id?: string
          diff?: NonNullable<Json>
          edited_at?: string
          edited_by?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_conversion_edits_conversion_id_fkey"
            columns: ["conversion_id"]
            isOneToOne: false
            referencedRelation: "commission_conversions"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_conversions: {
        Row: {
          base_kind: string | null
          commission_amount: number
          commission_pct: number
          commissionable: boolean
          company_id: string | null
          conversion_type: string | null
          created_at: string
          customer_email: string | null
          customer_name: string | null
          gateway: string | null
          id: string
          import_id: string | null
          manually_reviewed: boolean
          metabase_key: string | null
          mrr: number
          offer_name: string | null
          origem_cliente: string | null
          override_fields: string[]
          payment_month: string
          price_id: string | null
          recurrence_days: number | null
          resolved_payment_type:
            | Database["public"]["Enums"]["commission_payment_type"]
            | null
          resolved_plan: string | null
          resolved_seller_label: string | null
          resolved_seller_user_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sale_month: string
          seller_source: string | null
          source: string
          status: Database["public"]["Enums"]["commission_conversion_status"]
          stripe_conversion_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_kind?: string | null
          commission_amount?: number
          commission_pct?: number
          commissionable?: boolean
          company_id?: string | null
          conversion_type?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          gateway?: string | null
          id?: string
          import_id?: string | null
          manually_reviewed?: boolean
          metabase_key?: string | null
          mrr?: number
          offer_name?: string | null
          origem_cliente?: string | null
          override_fields?: string[]
          payment_month: string
          price_id?: string | null
          recurrence_days?: number | null
          resolved_payment_type?:
            | Database["public"]["Enums"]["commission_payment_type"]
            | null
          resolved_plan?: string | null
          resolved_seller_label?: string | null
          resolved_seller_user_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sale_month: string
          seller_source?: string | null
          source?: string
          status?: Database["public"]["Enums"]["commission_conversion_status"]
          stripe_conversion_id?: string | null
          updated_at?: string
        }
        Update: {
          base_kind?: string | null
          commission_amount?: number
          commission_pct?: number
          commissionable?: boolean
          company_id?: string | null
          conversion_type?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          gateway?: string | null
          id?: string
          import_id?: string | null
          manually_reviewed?: boolean
          metabase_key?: string | null
          mrr?: number
          offer_name?: string | null
          origem_cliente?: string | null
          override_fields?: string[]
          payment_month?: string
          price_id?: string | null
          recurrence_days?: number | null
          resolved_payment_type?:
            | Database["public"]["Enums"]["commission_payment_type"]
            | null
          resolved_plan?: string | null
          resolved_seller_label?: string | null
          resolved_seller_user_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sale_month?: string
          seller_source?: string | null
          source?: string
          status?: Database["public"]["Enums"]["commission_conversion_status"]
          stripe_conversion_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_conversions_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "commission_imports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_conversions_stripe_conversion_id_fkey"
            columns: ["stripe_conversion_id"]
            isOneToOne: false
            referencedRelation: "stripe_conversions"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_imports: {
        Row: {
          created_at: string
          id: string
          matched_count: number
          payment_month: string
          pending_count: number
          period_month: string
          row_count: number
          source_file: string | null
          status: Database["public"]["Enums"]["commission_import_status"]
          total_commission: number
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          matched_count?: number
          payment_month: string
          pending_count?: number
          period_month: string
          row_count?: number
          source_file?: string | null
          status?: Database["public"]["Enums"]["commission_import_status"]
          total_commission?: number
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          matched_count?: number
          payment_month?: string
          pending_count?: number
          period_month?: string
          row_count?: number
          source_file?: string | null
          status?: Database["public"]["Enums"]["commission_import_status"]
          total_commission?: number
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      commission_price_map: {
        Row: {
          area: string | null
          created_at: string
          id: string
          mrr_override: number | null
          offer_name: string | null
          payment_type:
            | Database["public"]["Enums"]["commission_payment_type"]
            | null
          plan_name: string | null
          price_id: string | null
          price_name: string | null
          requires_commission: boolean
          seller_label: string | null
          seller_user_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          created_at?: string
          id?: string
          mrr_override?: number | null
          offer_name?: string | null
          payment_type?:
            | Database["public"]["Enums"]["commission_payment_type"]
            | null
          plan_name?: string | null
          price_id?: string | null
          price_name?: string | null
          requires_commission?: boolean
          seller_label?: string | null
          seller_user_id?: string | null
          updated_at?: string
        }
        Update: {
          area?: string | null
          created_at?: string
          id?: string
          mrr_override?: number | null
          offer_name?: string | null
          payment_type?:
            | Database["public"]["Enums"]["commission_payment_type"]
            | null
          plan_name?: string | null
          price_id?: string | null
          price_name?: string | null
          requires_commission?: boolean
          seller_label?: string | null
          seller_user_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      commission_products: {
        Row: {
          area: string | null
          commission_base: string
          commission_percent: number
          created_at: string
          id: string
          name: string
          periodicity: string
          plan_mrr: number
          plan_name: string
          plan_value: number
          price_name: string | null
          product_id: string | null
          seller_id: string | null
          stripe_price_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          commission_base?: string
          commission_percent?: number
          created_at?: string
          id?: string
          name: string
          periodicity?: string
          plan_mrr?: number
          plan_name?: string
          plan_value?: number
          price_name?: string | null
          product_id?: string | null
          seller_id?: string | null
          stripe_price_id?: string | null
          updated_at?: string
        }
        Update: {
          area?: string | null
          commission_base?: string
          commission_percent?: number
          created_at?: string
          id?: string
          name?: string
          periodicity?: string
          plan_mrr?: number
          plan_name?: string
          plan_value?: number
          price_name?: string | null
          product_id?: string | null
          seller_id?: string | null
          stripe_price_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      commission_reference: {
        Row: {
          av_pct: number | null
          commission_pct: number
          coupon_id: string | null
          created_at: string
          id: string
          is_active: boolean
          payment_type: Database["public"]["Enums"]["commission_payment_type"]
          plan_mrr: number | null
          plan_name: string
          plan_price: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          av_pct?: number | null
          commission_pct?: number
          coupon_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          payment_type: Database["public"]["Enums"]["commission_payment_type"]
          plan_mrr?: number | null
          plan_name: string
          plan_price?: number | null
          updated_at?: string
        }
        Update: {
          av_pct?: number | null
          commission_pct?: number
          coupon_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          payment_type?: Database["public"]["Enums"]["commission_payment_type"]
          plan_mrr?: number | null
          plan_name?: string
          plan_price?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      commission_settings: {
        Row: {
          clawback_enabled: boolean
          commission_base: string
          created_at: string
          eligible_downgrade: boolean
          eligible_new: boolean
          eligible_reactivation: boolean
          eligible_renewal: boolean
          eligible_upsell: boolean
          guarantee_months: number
          id: string
          mult_new: number
          mult_reactivation: number
          mult_upsell: number
          payment_day: number
          reactivation_gap_months: number
          t_plus_months: number
          updated_at: string
          upsell_base: string
        }
        ComputedFields: never
        Insert: {
          clawback_enabled?: boolean
          commission_base?: string
          created_at?: string
          eligible_downgrade?: boolean
          eligible_new?: boolean
          eligible_reactivation?: boolean
          eligible_renewal?: boolean
          eligible_upsell?: boolean
          guarantee_months?: number
          id?: string
          mult_new?: number
          mult_reactivation?: number
          mult_upsell?: number
          payment_day?: number
          reactivation_gap_months?: number
          t_plus_months?: number
          updated_at?: string
          upsell_base?: string
        }
        Update: {
          clawback_enabled?: boolean
          commission_base?: string
          created_at?: string
          eligible_downgrade?: boolean
          eligible_new?: boolean
          eligible_reactivation?: boolean
          eligible_renewal?: boolean
          eligible_upsell?: boolean
          guarantee_months?: number
          id?: string
          mult_new?: number
          mult_reactivation?: number
          mult_upsell?: number
          payment_day?: number
          reactivation_gap_months?: number
          t_plus_months?: number
          updated_at?: string
          upsell_base?: string
        }
        Relationships: []
      }
      commission_triggers: {
        Row: {
          created_at: string
          extra_percent: number
          goal_id: string | null
          goal_type: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          extra_percent?: number
          goal_id?: string | null
          goal_type?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          extra_percent?: number
          goal_id?: string | null
          goal_type?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_triggers_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
        ]
      }
      commissions: {
        Row: {
          commission_amount: number
          created_at: string
          id: string
          opportunity_id: string
          payment_month: string
          product_id: string | null
          sale_date: string
          seller_id: string
          status: Database["public"]["Enums"]["commission_status"]
          type: Database["public"]["Enums"]["commission_type"]
        }
        ComputedFields: never
        Insert: {
          commission_amount?: number
          created_at?: string
          id?: string
          opportunity_id: string
          payment_month: string
          product_id?: string | null
          sale_date: string
          seller_id: string
          status?: Database["public"]["Enums"]["commission_status"]
          type?: Database["public"]["Enums"]["commission_type"]
        }
        Update: {
          commission_amount?: number
          created_at?: string
          id?: string
          opportunity_id?: string
          payment_month?: string
          product_id?: string | null
          sale_date?: string
          seller_id?: string
          status?: Database["public"]["Enums"]["commission_status"]
          type?: Database["public"]["Enums"]["commission_type"]
        }
        Relationships: [
          {
            foreignKeyName: "commissions_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "commission_products"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          ac_id: string | null
          company: string | null
          created_at: string
          created_by: string | null
          email: string | null
          icp_level: number | null
          id: string
          name: string
          phone: string | null
          segment: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_id?: string | null
          company?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          icp_level?: number | null
          id?: string
          name: string
          phone?: string | null
          segment?: string | null
          updated_at?: string
        }
        Update: {
          ac_id?: string | null
          company?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          icp_level?: number | null
          id?: string
          name?: string
          phone?: string | null
          segment?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      cs_assignment_rules: {
        Row: {
          created_at: string
          cs_user_ids: string[]
          id: string
          is_active: boolean
          mode: string
          position: number
          segment_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cs_user_ids?: string[]
          id?: string
          is_active?: boolean
          mode?: string
          position?: number
          segment_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          cs_user_ids?: string[]
          id?: string
          is_active?: boolean
          mode?: string
          position?: number
          segment_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cs_assignment_rules_segment_id_fkey"
            columns: ["segment_id"]
            isOneToOne: false
            referencedRelation: "cs_segments"
            referencedColumns: ["id"]
          },
        ]
      }
      cs_client_enrichment: {
        Row: {
          created_at: string
          email: string
          engagement_band: string | null
          engagement_imported_at: string | null
          engagement_score: number | null
          id: string
          industry: string | null
          notes: string | null
          source: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          engagement_band?: string | null
          engagement_imported_at?: string | null
          engagement_score?: number | null
          id?: string
          industry?: string | null
          notes?: string | null
          source?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          engagement_band?: string | null
          engagement_imported_at?: string | null
          engagement_score?: number | null
          id?: string
          industry?: string | null
          notes?: string | null
          source?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      cs_client_tags: {
        Row: {
          created_at: string
          created_by: string | null
          email: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email: string
          tag_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cs_client_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "cs_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      cs_contact_logs: {
        Row: {
          author_id: string
          channel: string
          chatwoot_conversation_id: number | null
          contacted_at: string
          created_at: string
          email: string
          id: string
          note: string | null
          outcome: string
          portfolio_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          channel?: string
          chatwoot_conversation_id?: number | null
          contacted_at?: string
          created_at?: string
          email: string
          id?: string
          note?: string | null
          outcome?: string
          portfolio_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          channel?: string
          chatwoot_conversation_id?: number | null
          contacted_at?: string
          created_at?: string
          email?: string
          id?: string
          note?: string | null
          outcome?: string
          portfolio_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cs_contact_logs_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "cs_portfolio"
            referencedColumns: ["id"]
          },
        ]
      }
      cs_engagement_config: {
        Row: {
          band_high: number
          band_low: number
          band_mid: number
          created_at: string
          id: string
          updated_at: string
          weight_churn_risk: number
          weight_conversations: number
          weight_csat: number
          weight_recency: number
          weight_tenure: number
        }
        ComputedFields: never
        Insert: {
          band_high?: number
          band_low?: number
          band_mid?: number
          created_at?: string
          id?: string
          updated_at?: string
          weight_churn_risk?: number
          weight_conversations?: number
          weight_csat?: number
          weight_recency?: number
          weight_tenure?: number
        }
        Update: {
          band_high?: number
          band_low?: number
          band_mid?: number
          created_at?: string
          id?: string
          updated_at?: string
          weight_churn_risk?: number
          weight_conversations?: number
          weight_csat?: number
          weight_recency?: number
          weight_tenure?: number
        }
        Relationships: []
      }
      cs_portfolio: {
        Row: {
          assigned_at: string | null
          assigned_by: string | null
          assignment_source: string
          cadence_days: number | null
          churn_risk_score: number | null
          churned_at: string | null
          company_name: string | null
          conversations_90d: number
          created_at: string
          cs_user_id: string | null
          data_inicio: string | null
          email: string
          engagement_band: string | null
          engagement_score: number | null
          id: string
          industry: string | null
          is_active: boolean
          last_client_message_at: string | null
          last_contact_at: string | null
          last_snapshot: string | null
          mrr: number
          next_contact_due: string | null
          nome_oferta: string | null
          origem_cliente: string | null
          plano: string | null
          previous_mrr: number | null
          recorrencia_pagamento: string | null
          segment_id: string | null
          stripe_price_id: string | null
          sub_key: string
          tenure_days: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string | null
          assigned_by?: string | null
          assignment_source?: string
          cadence_days?: number | null
          churn_risk_score?: number | null
          churned_at?: string | null
          company_name?: string | null
          conversations_90d?: number
          created_at?: string
          cs_user_id?: string | null
          data_inicio?: string | null
          email: string
          engagement_band?: string | null
          engagement_score?: number | null
          id?: string
          industry?: string | null
          is_active?: boolean
          last_client_message_at?: string | null
          last_contact_at?: string | null
          last_snapshot?: string | null
          mrr?: number
          next_contact_due?: string | null
          nome_oferta?: string | null
          origem_cliente?: string | null
          plano?: string | null
          previous_mrr?: number | null
          recorrencia_pagamento?: string | null
          segment_id?: string | null
          stripe_price_id?: string | null
          sub_key: string
          tenure_days?: number | null
          updated_at?: string
        }
        Update: {
          assigned_at?: string | null
          assigned_by?: string | null
          assignment_source?: string
          cadence_days?: number | null
          churn_risk_score?: number | null
          churned_at?: string | null
          company_name?: string | null
          conversations_90d?: number
          created_at?: string
          cs_user_id?: string | null
          data_inicio?: string | null
          email?: string
          engagement_band?: string | null
          engagement_score?: number | null
          id?: string
          industry?: string | null
          is_active?: boolean
          last_client_message_at?: string | null
          last_contact_at?: string | null
          last_snapshot?: string | null
          mrr?: number
          next_contact_due?: string | null
          nome_oferta?: string | null
          origem_cliente?: string | null
          plano?: string | null
          previous_mrr?: number | null
          recorrencia_pagamento?: string | null
          segment_id?: string | null
          stripe_price_id?: string | null
          sub_key?: string
          tenure_days?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cs_portfolio_segment_id_fkey"
            columns: ["segment_id"]
            isOneToOne: false
            referencedRelation: "cs_segments"
            referencedColumns: ["id"]
          },
        ]
      }
      cs_product_usage: {
        Row: {
          canal: string | null
          company_id: string
          email: string | null
          ie: number | null
          imported_at: string
          imported_by: string | null
          modulos: number | null
          plano: string | null
          pql_score: number | null
          pql_tier: string | null
          pts_a: number | null
          pts_b: number | null
          pts_c: number | null
          recorrencia: string | null
          reference_date: string
          segmento: string | null
          tier: string | null
          ultima_atividade: string | null
          usuarios: number | null
        }
        ComputedFields: never
        Insert: {
          canal?: string | null
          company_id: string
          email?: string | null
          ie?: number | null
          imported_at?: string
          imported_by?: string | null
          modulos?: number | null
          plano?: string | null
          pql_score?: number | null
          pql_tier?: string | null
          pts_a?: number | null
          pts_b?: number | null
          pts_c?: number | null
          recorrencia?: string | null
          reference_date: string
          segmento?: string | null
          tier?: string | null
          ultima_atividade?: string | null
          usuarios?: number | null
        }
        Update: {
          canal?: string | null
          company_id?: string
          email?: string | null
          ie?: number | null
          imported_at?: string
          imported_by?: string | null
          modulos?: number | null
          plano?: string | null
          pql_score?: number | null
          pql_tier?: string | null
          pts_a?: number | null
          pts_b?: number | null
          pts_c?: number | null
          recorrencia?: string | null
          reference_date?: string
          segmento?: string | null
          tier?: string | null
          ultima_atividade?: string | null
          usuarios?: number | null
        }
        Relationships: []
      }
      cs_segments: {
        Row: {
          cadence_days: number
          color: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          priority: number
          rules: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cadence_days?: number
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          priority?: number
          rules?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          cadence_days?: number
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          priority?: number
          rules?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      cs_tags: {
        Row: {
          color: string
          created_at: string
          created_by: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      cs_tasks: {
        Row: {
          assigned_to: string
          client_email: string
          client_name: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          description: string | null
          due_at: string
          id: string
          portfolio_id: string | null
          priority: string
          status: string
          task_type: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string
          client_email: string
          client_name?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          due_at?: string
          id?: string
          portfolio_id?: string | null
          priority?: string
          status?: string
          task_type?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string
          client_email?: string
          client_name?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          due_at?: string
          id?: string
          portfolio_id?: string | null
          priority?: string
          status?: string
          task_type?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      discount_clients: {
        Row: {
          cnpj: string | null
          company_name: string
          created_at: string
          cs_user_id: string | null
          embedded_software_value: number
          id: string
          is_active: boolean
          opportunity_id: string | null
          plan_type: Database["public"]["Enums"]["discount_plan_type"]
          saas_base_price: number
          saas_plan_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cnpj?: string | null
          company_name: string
          created_at?: string
          cs_user_id?: string | null
          embedded_software_value?: number
          id?: string
          is_active?: boolean
          opportunity_id?: string | null
          plan_type?: Database["public"]["Enums"]["discount_plan_type"]
          saas_base_price?: number
          saas_plan_name?: string
          updated_at?: string
        }
        Update: {
          cnpj?: string | null
          company_name?: string
          created_at?: string
          cs_user_id?: string | null
          embedded_software_value?: number
          id?: string
          is_active?: boolean
          opportunity_id?: string | null
          plan_type?: Database["public"]["Enums"]["discount_plan_type"]
          saas_base_price?: number
          saas_plan_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      discount_tiers: {
        Row: {
          created_at: string
          discount_value: number
          id: string
          is_active: boolean
          name: string
          position: number
          tpv_max: number | null
          tpv_min: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_value?: number
          id?: string
          is_active?: boolean
          name: string
          position?: number
          tpv_max?: number | null
          tpv_min: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          discount_value?: number
          id?: string
          is_active?: boolean
          name?: string
          position?: number
          tpv_max?: number | null
          tpv_min?: number
          updated_at?: string
        }
        Relationships: []
      }
      finance_settings: {
        Row: {
          avg_campaign_cost: number
          avg_churn_rate: number
          created_at: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avg_campaign_cost?: number
          avg_churn_rate?: number
          created_at?: string
          id?: string
          updated_at?: string
        }
        Update: {
          avg_campaign_cost?: number
          avg_churn_rate?: number
          created_at?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      goal_categories: {
        Row: {
          area: string
          auto_source: string
          component_category_ids: string[] | null
          created_at: string
          description: string | null
          goal_direction: string
          id: string
          is_active: boolean
          is_system: boolean
          metric_type: string
          name: string
          slug: string
          stripe_area: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area: string
          auto_source?: string
          component_category_ids?: string[] | null
          created_at?: string
          description?: string | null
          goal_direction?: string
          id?: string
          is_active?: boolean
          is_system?: boolean
          metric_type?: string
          name: string
          slug: string
          stripe_area?: string | null
          updated_at?: string
        }
        Update: {
          area?: string
          auto_source?: string
          component_category_ids?: string[] | null
          created_at?: string
          description?: string | null
          goal_direction?: string
          id?: string
          is_active?: boolean
          is_system?: boolean
          metric_type?: string
          name?: string
          slug?: string
          stripe_area?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      goal_growth_baselines: {
        Row: {
          created_at: string
          created_by: string | null
          effective_month: string
          growth_pct: number
          id: string
          note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          effective_month: string
          growth_pct?: number
          id?: string
          note?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          effective_month?: string
          growth_pct?: number
          id?: string
          note?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      goals: {
        Row: {
          campaign: string | null
          campaign_id: string | null
          category_id: string | null
          created_at: string
          id: string
          origem_cliente: string | null
          period_end: string
          period_start: string
          realized_override: number | null
          realized_source_note: string | null
          scope: string | null
          target_deals: number | null
          target_mrr: number | null
          target_pct: number
          target_tpv: number | null
          team_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          campaign?: string | null
          campaign_id?: string | null
          category_id?: string | null
          created_at?: string
          id?: string
          origem_cliente?: string | null
          period_end: string
          period_start: string
          realized_override?: number | null
          realized_source_note?: string | null
          scope?: string | null
          target_deals?: number | null
          target_mrr?: number | null
          target_pct?: number
          target_tpv?: number | null
          team_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          campaign?: string | null
          campaign_id?: string | null
          category_id?: string | null
          created_at?: string
          id?: string
          origem_cliente?: string | null
          period_end?: string
          period_start?: string
          realized_override?: number | null
          realized_source_note?: string | null
          scope?: string | null
          target_deals?: number | null
          target_mrr?: number | null
          target_pct?: number
          target_tpv?: number | null
          team_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "goals_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "sales_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_settings: {
        Row: {
          ac_account_url: string | null
          ac_webhook_secret: string | null
          chatwoot_account_id: number | null
          chatwoot_base_url: string | null
          chatwoot_last_event_at: string | null
          chatwoot_webhook_secret: string | null
          created_at: string
          id: string
          last_full_sync_at: string | null
          sync_log: Json | null
          sync_status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_account_url?: string | null
          ac_webhook_secret?: string | null
          chatwoot_account_id?: number | null
          chatwoot_base_url?: string | null
          chatwoot_last_event_at?: string | null
          chatwoot_webhook_secret?: string | null
          created_at?: string
          id?: string
          last_full_sync_at?: string | null
          sync_log?: Json | null
          sync_status?: string | null
          updated_at?: string
        }
        Update: {
          ac_account_url?: string | null
          ac_webhook_secret?: string | null
          chatwoot_account_id?: number | null
          chatwoot_base_url?: string | null
          chatwoot_last_event_at?: string | null
          chatwoot_webhook_secret?: string | null
          created_at?: string
          id?: string
          last_full_sync_at?: string | null
          sync_log?: Json | null
          sync_status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      integration_sync_errors: {
        Row: {
          ac_id: string | null
          created_at: string
          entity_type: string
          error_message: string
          id: string
          payload: Json | null
          resolved: boolean
        }
        ComputedFields: never
        Insert: {
          ac_id?: string | null
          created_at?: string
          entity_type: string
          error_message: string
          id?: string
          payload?: Json | null
          resolved?: boolean
        }
        Update: {
          ac_id?: string | null
          created_at?: string
          entity_type?: string
          error_message?: string
          id?: string
          payload?: Json | null
          resolved?: boolean
        }
        Relationships: []
      }
      invoice_log: {
        Row: {
          client_id: string
          created_at: string
          discount_applied: number
          final_value: number
          id: string
          original_value: number
          processed_at: string
          processed_by: string | null
          reference_month: string
          tier_id: string | null
          tpv_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          discount_applied?: number
          final_value?: number
          id?: string
          original_value?: number
          processed_at?: string
          processed_by?: string | null
          reference_month: string
          tier_id?: string | null
          tpv_amount?: number
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          discount_applied?: number
          final_value?: number
          id?: string
          original_value?: number
          processed_at?: string
          processed_by?: string | null
          reference_month?: string
          tier_id?: string | null
          tpv_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_log_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "discount_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_log_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "discount_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_import_rows: {
        Row: {
          created_at: string
          cw_conversation_ids: number[]
          cw_customer_replied: boolean
          cw_first_agent_email: string | null
          cw_first_agent_name: string | null
          cw_first_contact_at: string | null
          cw_last_label: string | null
          cw_last_status: string | null
          cw_match_method: string | null
          cw_total_conversations: number
          cw_total_messages: number
          extra: NonNullable<Json>
          hours_to_first_contact: number | null
          id: string
          import_id: string
          lead_campaign: string | null
          lead_created_at: string | null
          lead_email: string | null
          lead_name: string | null
          lead_origin: string | null
          lead_phone_normalized: string | null
          lead_phone_raw: string | null
          row_index: number
          sla_bucket: string | null
          stripe_converted_at: string | null
          stripe_mrr: number
          stripe_paying: boolean
          stripe_plan: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cw_conversation_ids?: number[]
          cw_customer_replied?: boolean
          cw_first_agent_email?: string | null
          cw_first_agent_name?: string | null
          cw_first_contact_at?: string | null
          cw_last_label?: string | null
          cw_last_status?: string | null
          cw_match_method?: string | null
          cw_total_conversations?: number
          cw_total_messages?: number
          extra?: NonNullable<Json>
          hours_to_first_contact?: number | null
          id?: string
          import_id: string
          lead_campaign?: string | null
          lead_created_at?: string | null
          lead_email?: string | null
          lead_name?: string | null
          lead_origin?: string | null
          lead_phone_normalized?: string | null
          lead_phone_raw?: string | null
          row_index: number
          sla_bucket?: string | null
          stripe_converted_at?: string | null
          stripe_mrr?: number
          stripe_paying?: boolean
          stripe_plan?: string | null
        }
        Update: {
          created_at?: string
          cw_conversation_ids?: number[]
          cw_customer_replied?: boolean
          cw_first_agent_email?: string | null
          cw_first_agent_name?: string | null
          cw_first_contact_at?: string | null
          cw_last_label?: string | null
          cw_last_status?: string | null
          cw_match_method?: string | null
          cw_total_conversations?: number
          cw_total_messages?: number
          extra?: NonNullable<Json>
          hours_to_first_contact?: number | null
          id?: string
          import_id?: string
          lead_campaign?: string | null
          lead_created_at?: string | null
          lead_email?: string | null
          lead_name?: string | null
          lead_origin?: string | null
          lead_phone_normalized?: string | null
          lead_phone_raw?: string | null
          row_index?: number
          sla_bucket?: string | null
          stripe_converted_at?: string | null
          stripe_mrr?: number
          stripe_paying?: boolean
          stripe_plan?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_import_rows_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "lead_imports"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_imports: {
        Row: {
          column_mapping: NonNullable<Json>
          created_at: string
          created_by: string | null
          error_message: string | null
          id: string
          matched_chatwoot: number
          matched_paying: number
          name: string
          source_file_name: string | null
          status: string
          total_rows: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          column_mapping?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          id?: string
          matched_chatwoot?: number
          matched_paying?: number
          name: string
          source_file_name?: string | null
          status?: string
          total_rows?: number
          updated_at?: string
        }
        Update: {
          column_mapping?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          id?: string
          matched_chatwoot?: number
          matched_paying?: number
          name?: string
          source_file_name?: string | null
          status?: string
          total_rows?: number
          updated_at?: string
        }
        Relationships: []
      }
      metabase_daily_raw: {
        Row: {
          amount: number
          area: string | null
          campaign_id: string | null
          capture_date: string
          captured_at: string
          category_id: string | null
          created_at: string
          currency: string
          deals_count: number
          dedupe_key: string
          id: string
          metric_key: string
          origem_cliente: string | null
          raw_payload: Json | null
          scope: string
          source: string
          source_url: string | null
          team_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          area?: string | null
          campaign_id?: string | null
          capture_date: string
          captured_at?: string
          category_id?: string | null
          created_at?: string
          currency?: string
          deals_count?: number
          dedupe_key: string
          id?: string
          metric_key: string
          origem_cliente?: string | null
          raw_payload?: Json | null
          scope?: string
          source?: string
          source_url?: string | null
          team_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          area?: string | null
          campaign_id?: string | null
          capture_date?: string
          captured_at?: string
          category_id?: string | null
          created_at?: string
          currency?: string
          deals_count?: number
          dedupe_key?: string
          id?: string
          metric_key?: string
          origem_cliente?: string | null
          raw_payload?: Json | null
          scope?: string
          source?: string
          source_url?: string | null
          team_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "metabase_daily_raw_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "goal_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      metabase_ingest_log: {
        Row: {
          data_ref: string | null
          error_message: string | null
          fonte: string
          id: string
          raw_payload: NonNullable<Json>
          received_at: string
          rows_received: number
          rows_written: number
          status: string
          target_table: string | null
        }
        ComputedFields: never
        Insert: {
          data_ref?: string | null
          error_message?: string | null
          fonte?: string
          id?: string
          raw_payload: NonNullable<Json>
          received_at?: string
          rows_received?: number
          rows_written?: number
          status?: string
          target_table?: string | null
        }
        Update: {
          data_ref?: string | null
          error_message?: string | null
          fonte?: string
          id?: string
          raw_payload?: NonNullable<Json>
          received_at?: string
          rows_received?: number
          rows_written?: number
          status?: string
          target_table?: string | null
        }
        Relationships: []
      }
      metabase_monthly_agg: {
        Row: {
          area: string | null
          campaign_id: string | null
          category_id: string | null
          created_at: string
          deals_count: number
          id: string
          last_synced_at: string
          metric_key: string
          origem_cliente: string | null
          realized_amount: number
          scope: string
          team_id: string | null
          updated_at: string
          user_id: string | null
          year_month: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          campaign_id?: string | null
          category_id?: string | null
          created_at?: string
          deals_count?: number
          id?: string
          last_synced_at?: string
          metric_key: string
          origem_cliente?: string | null
          realized_amount?: number
          scope?: string
          team_id?: string | null
          updated_at?: string
          user_id?: string | null
          year_month: string
        }
        Update: {
          area?: string | null
          campaign_id?: string | null
          category_id?: string | null
          created_at?: string
          deals_count?: number
          id?: string
          last_synced_at?: string
          metric_key?: string
          origem_cliente?: string | null
          realized_amount?: number
          scope?: string
          team_id?: string | null
          updated_at?: string
          user_id?: string | null
          year_month?: string
        }
        Relationships: [
          {
            foreignKeyName: "metabase_monthly_agg_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "goal_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      metas_ativos_pagantes_daily: {
        Row: {
          classificacao_company: string | null
          coletado_em: string
          company_id: string
          data_cancelamento: string | null
          data_execucao: string
          data_inicio: string | null
          data_pagamento: string | null
          data_snapshot: string
          email: string | null
          fonte: string
          gateway: string | null
          id: number
          mes_ref: string
          mrr: number | null
          nome_oferta: string | null
          origem_cliente: string | null
          plano: string | null
          previous_mrr: number | null
          recorrencia_pagamento: string | null
          status_assinatura: string
          status_pagamento: string | null
          stripe_price_id: string | null
          tipo_churn: string | null
          tipo_snapshot: string | null
        }
        ComputedFields: never
        Insert: {
          classificacao_company?: string | null
          coletado_em?: string
          company_id?: string
          data_cancelamento?: string | null
          data_execucao: string
          data_inicio?: string | null
          data_pagamento?: string | null
          data_snapshot: string
          email?: string | null
          fonte: string
          gateway?: string | null
          id?: number
          mes_ref: string
          mrr?: number | null
          nome_oferta?: string | null
          origem_cliente?: string | null
          plano?: string | null
          previous_mrr?: number | null
          recorrencia_pagamento?: string | null
          status_assinatura: string
          status_pagamento?: string | null
          stripe_price_id?: string | null
          tipo_churn?: string | null
          tipo_snapshot?: string | null
        }
        Update: {
          classificacao_company?: string | null
          coletado_em?: string
          company_id?: string
          data_cancelamento?: string | null
          data_execucao?: string
          data_inicio?: string | null
          data_pagamento?: string | null
          data_snapshot?: string
          email?: string | null
          fonte?: string
          gateway?: string | null
          id?: number
          mes_ref?: string
          mrr?: number | null
          nome_oferta?: string | null
          origem_cliente?: string | null
          plano?: string | null
          previous_mrr?: number | null
          recorrencia_pagamento?: string | null
          status_assinatura?: string
          status_pagamento?: string | null
          stripe_price_id?: string | null
          tipo_churn?: string | null
          tipo_snapshot?: string | null
        }
        Relationships: []
      }
      metas_ativos_pagantes_monthly: {
        Row: {
          classificacao_company: string | null
          coletado_em: string | null
          company_id: string | null
          created_at: string
          data_cancelamento: string | null
          data_execucao: string | null
          data_inicio: string | null
          data_pagamento: string | null
          data_snapshot: string
          email: string | null
          fonte: string | null
          gateway: string | null
          id: string
          mes_fechado: string
          mes_ref: string | null
          mrr: number | null
          nome_oferta: string | null
          origem_cliente: string | null
          plano: string | null
          previous_mrr: number | null
          recorrencia_pagamento: string | null
          status_assinatura: string | null
          status_pagamento: string | null
          stripe_price_id: string | null
          tipo_churn: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          classificacao_company?: string | null
          coletado_em?: string | null
          company_id?: string | null
          created_at?: string
          data_cancelamento?: string | null
          data_execucao?: string | null
          data_inicio?: string | null
          data_pagamento?: string | null
          data_snapshot: string
          email?: string | null
          fonte?: string | null
          gateway?: string | null
          id?: string
          mes_fechado: string
          mes_ref?: string | null
          mrr?: number | null
          nome_oferta?: string | null
          origem_cliente?: string | null
          plano?: string | null
          previous_mrr?: number | null
          recorrencia_pagamento?: string | null
          status_assinatura?: string | null
          status_pagamento?: string | null
          stripe_price_id?: string | null
          tipo_churn?: string | null
          updated_at?: string
        }
        Update: {
          classificacao_company?: string | null
          coletado_em?: string | null
          company_id?: string | null
          created_at?: string
          data_cancelamento?: string | null
          data_execucao?: string | null
          data_inicio?: string | null
          data_pagamento?: string | null
          data_snapshot?: string
          email?: string | null
          fonte?: string | null
          gateway?: string | null
          id?: string
          mes_fechado?: string
          mes_ref?: string | null
          mrr?: number | null
          nome_oferta?: string | null
          origem_cliente?: string | null
          plano?: string | null
          previous_mrr?: number | null
          recorrencia_pagamento?: string | null
          status_assinatura?: string | null
          status_pagamento?: string | null
          stripe_price_id?: string | null
          tipo_churn?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      metas_churn_daily: {
        Row: {
          activation_date: string | null
          cd_promo: string | null
          cell_phone: string | null
          churn_at: string | null
          coletado_em: string
          company_id: string
          cupom_aplicado: string | null
          data_extracao: string
          data_pagamento: string | null
          data_pedido_cancelamento: string | null
          data_ref_analise: string | null
          data_ref_churn: string | null
          email: string | null
          final_vigencia_plano: string | null
          fonte: string
          gateway: string | null
          id: number
          id_oferta: string | null
          inicio_vigencia_plano: string | null
          intervalo_cobranca_stripe: string | null
          is_4blue_customer: boolean | null
          is_bonus: boolean | null
          is_freetrial: boolean | null
          is_illuminist: boolean | null
          is_paying: boolean | null
          is_perpetual: boolean | null
          is_refund: boolean | null
          is_trial: boolean | null
          mes_ref: string
          mes_ref_data: string
          nome_oferta: string | null
          origem_cliente: string | null
          owner_id: string | null
          plano: string | null
          preco_stripe: number | null
          reason: string | null
          recorrencia_pagamento: number | null
          revertido_em: string | null
          sck: string | null
          segmento: string | null
          status_transacao: string | null
          status_vitalicio: string | null
          stripe_price_name: string | null
          tipo_churn: string | null
          total_mrr: number | null
          valor_pago: number | null
          vigencia: number | null
          visto_primeira_vez_em: string
        }
        ComputedFields: never
        Insert: {
          activation_date?: string | null
          cd_promo?: string | null
          cell_phone?: string | null
          churn_at?: string | null
          coletado_em?: string
          company_id: string
          cupom_aplicado?: string | null
          data_extracao: string
          data_pagamento?: string | null
          data_pedido_cancelamento?: string | null
          data_ref_analise?: string | null
          data_ref_churn?: string | null
          email?: string | null
          final_vigencia_plano?: string | null
          fonte: string
          gateway?: string | null
          id?: never
          id_oferta?: string | null
          inicio_vigencia_plano?: string | null
          intervalo_cobranca_stripe?: string | null
          is_4blue_customer?: boolean | null
          is_bonus?: boolean | null
          is_freetrial?: boolean | null
          is_illuminist?: boolean | null
          is_paying?: boolean | null
          is_perpetual?: boolean | null
          is_refund?: boolean | null
          is_trial?: boolean | null
          mes_ref: string
          mes_ref_data: string
          nome_oferta?: string | null
          origem_cliente?: string | null
          owner_id?: string | null
          plano?: string | null
          preco_stripe?: number | null
          reason?: string | null
          recorrencia_pagamento?: number | null
          revertido_em?: string | null
          sck?: string | null
          segmento?: string | null
          status_transacao?: string | null
          status_vitalicio?: string | null
          stripe_price_name?: string | null
          tipo_churn?: string | null
          total_mrr?: number | null
          valor_pago?: number | null
          vigencia?: number | null
          visto_primeira_vez_em: string
        }
        Update: {
          activation_date?: string | null
          cd_promo?: string | null
          cell_phone?: string | null
          churn_at?: string | null
          coletado_em?: string
          company_id?: string
          cupom_aplicado?: string | null
          data_extracao?: string
          data_pagamento?: string | null
          data_pedido_cancelamento?: string | null
          data_ref_analise?: string | null
          data_ref_churn?: string | null
          email?: string | null
          final_vigencia_plano?: string | null
          fonte?: string
          gateway?: string | null
          id?: never
          id_oferta?: string | null
          inicio_vigencia_plano?: string | null
          intervalo_cobranca_stripe?: string | null
          is_4blue_customer?: boolean | null
          is_bonus?: boolean | null
          is_freetrial?: boolean | null
          is_illuminist?: boolean | null
          is_paying?: boolean | null
          is_perpetual?: boolean | null
          is_refund?: boolean | null
          is_trial?: boolean | null
          mes_ref?: string
          mes_ref_data?: string
          nome_oferta?: string | null
          origem_cliente?: string | null
          owner_id?: string | null
          plano?: string | null
          preco_stripe?: number | null
          reason?: string | null
          recorrencia_pagamento?: number | null
          revertido_em?: string | null
          sck?: string | null
          segmento?: string | null
          status_transacao?: string | null
          status_vitalicio?: string | null
          stripe_price_name?: string | null
          tipo_churn?: string | null
          total_mrr?: number | null
          valor_pago?: number | null
          vigencia?: number | null
          visto_primeira_vez_em?: string
        }
        Relationships: []
      }
      metas_churn_historico: {
        Row: {
          company_id: string | null
          created_at: string
          data_cancelamento: string
          data_inicio: string | null
          email_norm: string
          fonte: string
          gateway: string | null
          id: string
          motivo: string | null
          mrr: number | null
          nome_oferta: string | null
          plano: string | null
          tipo_churn: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          data_cancelamento: string
          data_inicio?: string | null
          email_norm: string
          fonte?: string
          gateway?: string | null
          id?: string
          motivo?: string | null
          mrr?: number | null
          nome_oferta?: string | null
          plano?: string | null
          tipo_churn?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          data_cancelamento?: string
          data_inicio?: string | null
          email_norm?: string
          fonte?: string
          gateway?: string | null
          id?: string
          motivo?: string | null
          mrr?: number | null
          nome_oferta?: string | null
          plano?: string | null
          tipo_churn?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      metas_churn_mensal: {
        Row: {
          churn_mrr_inicio_mes: number | null
          coletado_em: string
          data_corte: string
          fonte: string
          mes_ref: string
          pct_base: string | null
          pct_churn: number | null
          qtd_churn: number | null
          tipo_snapshot: string
        }
        ComputedFields: never
        Insert: {
          churn_mrr_inicio_mes?: number | null
          coletado_em?: string
          data_corte: string
          fonte?: string
          mes_ref: string
          pct_base?: string | null
          pct_churn?: number | null
          qtd_churn?: number | null
          tipo_snapshot?: string
        }
        Update: {
          churn_mrr_inicio_mes?: number | null
          coletado_em?: string
          data_corte?: string
          fonte?: string
          mes_ref?: string
          pct_base?: string | null
          pct_churn?: number | null
          qtd_churn?: number | null
          tipo_snapshot?: string
        }
        Relationships: []
      }
      metas_daily: {
        Row: {
          area: string
          classificacao: string
          coletado_em: string
          data: string
          fonte: string
          id: number
          link_rastreavel: string | null
          mes_ref: string
          mrr_mtd: number
          qtd_mtd: number
          tipo_snapshot: string
          vendedor: string
        }
        ComputedFields: never
        Insert: {
          area?: string
          classificacao: string
          coletado_em?: string
          data: string
          fonte?: string
          id?: number
          link_rastreavel?: string | null
          mes_ref: string
          mrr_mtd?: number
          qtd_mtd?: number
          tipo_snapshot?: string
          vendedor?: string
        }
        Update: {
          area?: string
          classificacao?: string
          coletado_em?: string
          data?: string
          fonte?: string
          id?: number
          link_rastreavel?: string | null
          mes_ref?: string
          mrr_mtd?: number
          qtd_mtd?: number
          tipo_snapshot?: string
          vendedor?: string
        }
        Relationships: []
      }
      metas_de_para_price_id: {
        Row: {
          area: string | null
          ativo: boolean
          atualizado_em: string
          criado_em: string
          nome_oferta: string | null
          observacao: string | null
          plano: string | null
          stripe_price_id: string
          team_id: string | null
          user_id: string | null
          vendedor: string | null
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          nome_oferta?: string | null
          observacao?: string | null
          plano?: string | null
          stripe_price_id: string
          team_id?: string | null
          user_id?: string | null
          vendedor?: string | null
        }
        Update: {
          area?: string | null
          ativo?: boolean
          atualizado_em?: string
          criado_em?: string
          nome_oferta?: string | null
          observacao?: string | null
          plano?: string | null
          stripe_price_id?: string
          team_id?: string | null
          user_id?: string | null
          vendedor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "metas_de_para_price_id_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metas_de_para_price_id_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      metas_mrr_mensal: {
        Row: {
          ativos_pagantes: number | null
          coletado_em: string
          data_corte: string
          fonte: string
          mes_ref: string
          mrr_total: number
          net_mrr: number | null
          tipo_snapshot: string
        }
        ComputedFields: never
        Insert: {
          ativos_pagantes?: number | null
          coletado_em?: string
          data_corte: string
          fonte?: string
          mes_ref: string
          mrr_total: number
          net_mrr?: number | null
          tipo_snapshot?: string
        }
        Update: {
          ativos_pagantes?: number | null
          coletado_em?: string
          data_corte?: string
          fonte?: string
          mes_ref?: string
          mrr_total?: number
          net_mrr?: number | null
          tipo_snapshot?: string
        }
        Relationships: []
      }
      metas_novos_pagantes_daily: {
        Row: {
          area: string
          classificacao: string
          coletado_em: string
          created_at: string
          data: string
          fonte: string | null
          id: string
          mes_ref: string | null
          mrr_mtd: number
          qtd_mtd: number
          tipo_snapshot: string | null
          updated_at: string
          vendedor: string
        }
        ComputedFields: never
        Insert: {
          area?: string
          classificacao: string
          coletado_em?: string
          created_at?: string
          data: string
          fonte?: string | null
          id?: string
          mes_ref?: string | null
          mrr_mtd?: number
          qtd_mtd?: number
          tipo_snapshot?: string | null
          updated_at?: string
          vendedor?: string
        }
        Update: {
          area?: string
          classificacao?: string
          coletado_em?: string
          created_at?: string
          data?: string
          fonte?: string | null
          id?: string
          mes_ref?: string | null
          mrr_mtd?: number
          qtd_mtd?: number
          tipo_snapshot?: string | null
          updated_at?: string
          vendedor?: string
        }
        Relationships: []
      }
      metas_origem_daily: {
        Row: {
          base: string
          coletado_em: string
          data: string
          data_execucao: string
          fonte: string
          id: number
          mes_ref: string
          metrica: string
          mrr_mtd: number | null
          origem_cliente: string
          qtd_mtd: number | null
          tipo_snapshot: string
        }
        ComputedFields: never
        Insert: {
          base: string
          coletado_em?: string
          data: string
          data_execucao: string
          fonte: string
          id?: number
          mes_ref: string
          metrica: string
          mrr_mtd?: number | null
          origem_cliente: string
          qtd_mtd?: number | null
          tipo_snapshot?: string
        }
        Update: {
          base?: string
          coletado_em?: string
          data?: string
          data_execucao?: string
          fonte?: string
          id?: number
          mes_ref?: string
          metrica?: string
          mrr_mtd?: number | null
          origem_cliente?: string
          qtd_mtd?: number | null
          tipo_snapshot?: string
        }
        Relationships: []
      }
      metas_pre_churn: {
        Row: {
          company_id: number
          data_pagamento: string | null
          data_pedido: string | null
          data_ref: string
          descricao: string | null
          dias_atraso: number | null
          email_norm: string | null
          final_vigencia: string | null
          future_churn_at: string | null
          id: string
          imported_at: string
          inicio_vigencia: string | null
          motivo: string | null
          mrr: number
          origem_cliente: string | null
          phone: string | null
          plano: string | null
          reembolso: boolean | null
          sck: string | null
          segmento: string | null
          tipo: string
          vitalicio: boolean
        }
        ComputedFields: never
        Insert: {
          company_id: number
          data_pagamento?: string | null
          data_pedido?: string | null
          data_ref: string
          descricao?: string | null
          dias_atraso?: number | null
          email_norm?: string | null
          final_vigencia?: string | null
          future_churn_at?: string | null
          id?: string
          imported_at?: string
          inicio_vigencia?: string | null
          motivo?: string | null
          mrr?: number
          origem_cliente?: string | null
          phone?: string | null
          plano?: string | null
          reembolso?: boolean | null
          sck?: string | null
          segmento?: string | null
          tipo: string
          vitalicio?: boolean
        }
        Update: {
          company_id?: number
          data_pagamento?: string | null
          data_pedido?: string | null
          data_ref?: string
          descricao?: string | null
          dias_atraso?: number | null
          email_norm?: string | null
          final_vigencia?: string | null
          future_churn_at?: string | null
          id?: string
          imported_at?: string
          inicio_vigencia?: string | null
          motivo?: string | null
          mrr?: number
          origem_cliente?: string | null
          phone?: string | null
          plano?: string | null
          reembolso?: boolean | null
          sck?: string | null
          segmento?: string | null
          tipo?: string
          vitalicio?: boolean
        }
        Relationships: []
      }
      metas_price_daily: {
        Row: {
          classificacao: string
          coletado_em: string
          data: string
          fonte: string
          gateway: string | null
          id: number
          mes_ref: string
          mrr_mtd: number
          nome_oferta: string | null
          origem_cliente: string | null
          qtd_mtd: number
          stripe_price_id: string
          tipo_snapshot: string
        }
        ComputedFields: never
        Insert: {
          classificacao: string
          coletado_em?: string
          data: string
          fonte?: string
          gateway?: string | null
          id?: number
          mes_ref: string
          mrr_mtd?: number
          nome_oferta?: string | null
          origem_cliente?: string | null
          qtd_mtd?: number
          stripe_price_id?: string
          tipo_snapshot?: string
        }
        Update: {
          classificacao?: string
          coletado_em?: string
          data?: string
          fonte?: string
          gateway?: string | null
          id?: number
          mes_ref?: string
          mrr_mtd?: number
          nome_oferta?: string | null
          origem_cliente?: string | null
          qtd_mtd?: number
          stripe_price_id?: string
          tipo_snapshot?: string
        }
        Relationships: []
      }
      metas_snapshot_diario: {
        Row: {
          area: string | null
          category_id: string | null
          coletado_em: string
          data: string
          data_execucao: string | null
          deals_count: number | null
          fonte: string | null
          id: string
          mes_ref: string
          metric_key: string
          origem_cliente: string | null
          origem_leitura: string
          realized_amount: number | null
          scope: string
          tipo_snapshot: string
          year_month: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          category_id?: string | null
          coletado_em?: string
          data: string
          data_execucao?: string | null
          deals_count?: number | null
          fonte?: string | null
          id?: string
          mes_ref: string
          metric_key: string
          origem_cliente?: string | null
          origem_leitura?: string
          realized_amount?: number | null
          scope?: string
          tipo_snapshot?: string
          year_month: string
        }
        Update: {
          area?: string | null
          category_id?: string | null
          coletado_em?: string
          data?: string
          data_execucao?: string | null
          deals_count?: number | null
          fonte?: string | null
          id?: string
          mes_ref?: string
          metric_key?: string
          origem_cliente?: string | null
          origem_leitura?: string
          realized_amount?: number | null
          scope?: string
          tipo_snapshot?: string
          year_month?: string
        }
        Relationships: []
      }
      metas_trials_daily: {
        Row: {
          bucket: string
          business_segment: string | null
          coletado_em: string
          company_id: string | null
          data: string
          data_conversao: string | null
          data_extracao: string | null
          data_fim_trial: string | null
          data_freetrial: string | null
          data_pagamento_trial: string | null
          dias_to_pagante: number | null
          first_offer_id_paid: string | null
          first_offer_name_paid: string | null
          first_plan_paid: string | null
          fonte: string
          gateway: string | null
          id: number
          id_oferta: string | null
          is_4blue_customer: string | null
          mes_conversao: string | null
          mes_ref: string
          min_to_pagante: number | null
          nome_oferta: string | null
          paid_mrr: number | null
          plano: string | null
          sck: string | null
          status_conversao: string
          status_onboarding: string | null
          stripe_price_id: string | null
          tipo_snapshot: string
          total_mrr: number | null
        }
        ComputedFields: never
        Insert: {
          bucket: string
          business_segment?: string | null
          coletado_em?: string
          company_id?: string | null
          data: string
          data_conversao?: string | null
          data_extracao?: string | null
          data_fim_trial?: string | null
          data_freetrial?: string | null
          data_pagamento_trial?: string | null
          dias_to_pagante?: number | null
          first_offer_id_paid?: string | null
          first_offer_name_paid?: string | null
          first_plan_paid?: string | null
          fonte: string
          gateway?: string | null
          id?: number
          id_oferta?: string | null
          is_4blue_customer?: string | null
          mes_conversao?: string | null
          mes_ref: string
          min_to_pagante?: number | null
          nome_oferta?: string | null
          paid_mrr?: number | null
          plano?: string | null
          sck?: string | null
          status_conversao: string
          status_onboarding?: string | null
          stripe_price_id?: string | null
          tipo_snapshot?: string
          total_mrr?: number | null
        }
        Update: {
          bucket?: string
          business_segment?: string | null
          coletado_em?: string
          company_id?: string | null
          data?: string
          data_conversao?: string | null
          data_extracao?: string | null
          data_fim_trial?: string | null
          data_freetrial?: string | null
          data_pagamento_trial?: string | null
          dias_to_pagante?: number | null
          first_offer_id_paid?: string | null
          first_offer_name_paid?: string | null
          first_plan_paid?: string | null
          fonte?: string
          gateway?: string | null
          id?: number
          id_oferta?: string | null
          is_4blue_customer?: string | null
          mes_conversao?: string | null
          mes_ref?: string
          min_to_pagante?: number | null
          nome_oferta?: string | null
          paid_mrr?: number | null
          plano?: string | null
          sck?: string | null
          status_conversao?: string
          status_onboarding?: string | null
          stripe_price_id?: string | null
          tipo_snapshot?: string
          total_mrr?: number | null
        }
        Relationships: []
      }
      operational_goal_overrides: {
        Row: {
          area: string
          created_at: string
          growth_pct: number
          id: string
          updated_at: string
          updated_by: string | null
          year_month: string
        }
        ComputedFields: never
        Insert: {
          area: string
          created_at?: string
          growth_pct: number
          id?: string
          updated_at?: string
          updated_by?: string | null
          year_month: string
        }
        Update: {
          area?: string
          created_at?: string
          growth_pct?: number
          id?: string
          updated_at?: string
          updated_by?: string | null
          year_month?: string
        }
        Relationships: []
      }
      opportunities: {
        Row: {
          ac_id: string | null
          ac_stage_changed_at: string | null
          attribution: Database["public"]["Enums"]["attribution_model"] | null
          billing_type: string
          cancellation_date: string | null
          category_id: string | null
          closed_at: string | null
          company: string | null
          consultant_id: string | null
          contact_id: string | null
          converted_at: string | null
          created_at: string
          estimated_close_date: string | null
          estimated_mrr: number | null
          estimated_tpv: number | null
          id: string
          is_active: boolean
          last_interaction_at: string | null
          loss_reason: string | null
          name: string
          notes: string | null
          opportunity_created_at: string | null
          origin: Database["public"]["Enums"]["lead_origin"]
          phone: string | null
          pipeline_id: string | null
          previous_stage: string | null
          probability: number | null
          product_id: string | null
          stage: string
          stripe_customer_id: string | null
          stripe_pending_since: string | null
          stripe_price_id: string | null
          stripe_subscription_id: string | null
          sub_origin: string | null
          take_rate: number | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_id?: string | null
          ac_stage_changed_at?: string | null
          attribution?: Database["public"]["Enums"]["attribution_model"] | null
          billing_type?: string
          cancellation_date?: string | null
          category_id?: string | null
          closed_at?: string | null
          company?: string | null
          consultant_id?: string | null
          contact_id?: string | null
          converted_at?: string | null
          created_at?: string
          estimated_close_date?: string | null
          estimated_mrr?: number | null
          estimated_tpv?: number | null
          id?: string
          is_active?: boolean
          last_interaction_at?: string | null
          loss_reason?: string | null
          name: string
          notes?: string | null
          opportunity_created_at?: string | null
          origin?: Database["public"]["Enums"]["lead_origin"]
          phone?: string | null
          pipeline_id?: string | null
          previous_stage?: string | null
          probability?: number | null
          product_id?: string | null
          stage?: string
          stripe_customer_id?: string | null
          stripe_pending_since?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          sub_origin?: string | null
          take_rate?: number | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          ac_id?: string | null
          ac_stage_changed_at?: string | null
          attribution?: Database["public"]["Enums"]["attribution_model"] | null
          billing_type?: string
          cancellation_date?: string | null
          category_id?: string | null
          closed_at?: string | null
          company?: string | null
          consultant_id?: string | null
          contact_id?: string | null
          converted_at?: string | null
          created_at?: string
          estimated_close_date?: string | null
          estimated_mrr?: number | null
          estimated_tpv?: number | null
          id?: string
          is_active?: boolean
          last_interaction_at?: string | null
          loss_reason?: string | null
          name?: string
          notes?: string | null
          opportunity_created_at?: string | null
          origin?: Database["public"]["Enums"]["lead_origin"]
          phone?: string | null
          pipeline_id?: string | null
          previous_stage?: string | null
          probability?: number | null
          product_id?: string | null
          stage?: string
          stripe_customer_id?: string | null
          stripe_pending_since?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          sub_origin?: string | null
          take_rate?: number | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "pipelines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "commission_products"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_tags: {
        Row: {
          created_at: string
          created_by: string | null
          opportunity_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          opportunity_id: string
          tag_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          opportunity_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_tags_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunity_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_stages: {
        Row: {
          ac_id: string | null
          color: string | null
          created_at: string
          id: string
          is_lost: boolean
          is_won: boolean
          name: string
          pipeline_id: string
          position: number
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_id?: string | null
          color?: string | null
          created_at?: string
          id?: string
          is_lost?: boolean
          is_won?: boolean
          name: string
          pipeline_id?: string
          position?: number
          slug: string
          updated_at?: string
        }
        Update: {
          ac_id?: string | null
          color?: string | null
          created_at?: string
          id?: string
          is_lost?: boolean
          is_won?: boolean
          name?: string
          pipeline_id?: string
          position?: number
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_stages_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "pipelines"
            referencedColumns: ["id"]
          },
        ]
      }
      pipelines: {
        Row: {
          ac_id: string | null
          created_at: string
          description: string | null
          id: string
          is_default: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_default?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          ac_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_default?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      precificacao_insumos: {
        Row: {
          created_at: string
          custo_acao: number | null
          custo_minuto: number | null
          id: string
          nome: string
          qntde_minutos: number | null
          source_file: string | null
          tipo: string
          updated_at: string
          valor_insumo: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_acao?: number | null
          custo_minuto?: number | null
          id?: string
          nome: string
          qntde_minutos?: number | null
          source_file?: string | null
          tipo: string
          updated_at?: string
          valor_insumo?: number | null
        }
        Update: {
          created_at?: string
          custo_acao?: number | null
          custo_minuto?: number | null
          id?: string
          nome?: string
          qntde_minutos?: number | null
          source_file?: string | null
          tipo?: string
          updated_at?: string
          valor_insumo?: number | null
        }
        Relationships: []
      }
      precificacao_proposal_logs: {
        Row: {
          action: string
          id: string
          performed_at: string
          performed_by: string | null
          proposal_id: string
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          id?: string
          performed_at?: string
          performed_by?: string | null
          proposal_id: string
          snapshot?: NonNullable<Json>
        }
        Update: {
          action?: string
          id?: string
          performed_at?: string
          performed_by?: string | null
          proposal_id?: string
          snapshot?: NonNullable<Json>
        }
        Relationships: []
      }
      precificacao_proposals: {
        Row: {
          client_company: string | null
          client_name: string
          consultant: string | null
          created_at: string
          created_by: string | null
          custom_blocks: NonNullable<Json>
          discount_pct: number
          id: string
          items: NonNullable<Json>
          notes: string | null
          parent_id: string | null
          payment: string | null
          proposal_date: string | null
          proposal_number: string | null
          total_annual: number
          total_monthly: number
          validity: number
          version: number
        }
        ComputedFields: never
        Insert: {
          client_company?: string | null
          client_name: string
          consultant?: string | null
          created_at?: string
          created_by?: string | null
          custom_blocks?: NonNullable<Json>
          discount_pct?: number
          id?: string
          items?: NonNullable<Json>
          notes?: string | null
          parent_id?: string | null
          payment?: string | null
          proposal_date?: string | null
          proposal_number?: string | null
          total_annual?: number
          total_monthly?: number
          validity?: number
          version?: number
        }
        Update: {
          client_company?: string | null
          client_name?: string
          consultant?: string | null
          created_at?: string
          created_by?: string | null
          custom_blocks?: NonNullable<Json>
          discount_pct?: number
          id?: string
          items?: NonNullable<Json>
          notes?: string | null
          parent_id?: string | null
          payment?: string | null
          proposal_date?: string | null
          proposal_number?: string | null
          total_annual?: number
          total_monthly?: number
          validity?: number
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "precificacao_proposals_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "precificacao_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_proposals: {
        Row: {
          client_doc: string | null
          client_email: string | null
          client_name: string
          client_phone: string | null
          created_at: string
          created_by: string | null
          discount_pct: number
          executive_summary: string | null
          id: string
          items: NonNullable<Json>
          opportunity_id: string | null
          payment_terms: string | null
          pdf_url: string | null
          proposal_number: string | null
          status: string
          total_annual: number
          total_monthly: number
          total_setup: number
          updated_at: string
          valid_until: string | null
          version_id: string
        }
        ComputedFields: never
        Insert: {
          client_doc?: string | null
          client_email?: string | null
          client_name: string
          client_phone?: string | null
          created_at?: string
          created_by?: string | null
          discount_pct?: number
          executive_summary?: string | null
          id?: string
          items?: NonNullable<Json>
          opportunity_id?: string | null
          payment_terms?: string | null
          pdf_url?: string | null
          proposal_number?: string | null
          status?: string
          total_annual?: number
          total_monthly?: number
          total_setup?: number
          updated_at?: string
          valid_until?: string | null
          version_id: string
        }
        Update: {
          client_doc?: string | null
          client_email?: string | null
          client_name?: string
          client_phone?: string | null
          created_at?: string
          created_by?: string | null
          discount_pct?: number
          executive_summary?: string | null
          id?: string
          items?: NonNullable<Json>
          opportunity_id?: string | null
          payment_terms?: string | null
          pdf_url?: string | null
          proposal_number?: string | null
          status?: string
          total_annual?: number
          total_monthly?: number
          total_setup?: number
          updated_at?: string
          valid_until?: string | null
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pricing_proposals_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_proposals_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "pricing_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_versions: {
        Row: {
          change_type: string | null
          created_at: string
          created_by: string | null
          description: string | null
          file_name: string | null
          id: string
          is_active: boolean
          name: string
          snapshot: NonNullable<Json>
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          change_type?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_name?: string | null
          id?: string
          is_active?: boolean
          name: string
          snapshot?: NonNullable<Json>
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          change_type?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          file_name?: string | null
          id?: string
          is_active?: boolean
          name?: string
          snapshot?: NonNullable<Json>
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          birth_date: string | null
          created_at: string
          deactivated_at: string | null
          email: string | null
          full_name: string | null
          id: string
          is_active: boolean
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          birth_date?: string | null
          created_at?: string
          deactivated_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          is_active?: boolean
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          birth_date?: string | null
          created_at?: string
          deactivated_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          is_active?: boolean
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      proposal_templates: {
        Row: {
          created_at: string
          created_by: string | null
          custom_blocks: NonNullable<Json>
          description: string | null
          id: string
          is_default: boolean
          logo: string | null
          name: string
          parent_id: string | null
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          custom_blocks?: NonNullable<Json>
          description?: string | null
          id?: string
          is_default?: boolean
          logo?: string | null
          name: string
          parent_id?: string | null
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          custom_blocks?: NonNullable<Json>
          description?: string | null
          id?: string
          is_default?: boolean
          logo?: string | null
          name?: string
          parent_id?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "proposal_templates_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "proposal_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_campaign_contacts: {
        Row: {
          ac_last_stage: string | null
          ac_last_stage_at: string | null
          ac_synced_at: string | null
          campaign_id: string
          company: string | null
          created_at: string
          cw_first_contact_at: string | null
          email: string | null
          email_norm: string | null
          extra: NonNullable<Json>
          handled_by_human: boolean
          handled_by_ia: boolean
          ia_source: string | null
          id: string
          last_touch_at: string | null
          match_method: string | null
          matched_ac_deal_id: string | null
          matched_chatwoot_contact_id: number | null
          matched_contact_id: string | null
          matched_opportunity_id: string | null
          mrr_generated: number
          name: string | null
          notes: string | null
          ops_contacted: boolean
          ops_contacted_at: string | null
          ops_contacted_by: string | null
          ops_notes: string | null
          phone: string | null
          phone_digits: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ac_last_stage?: string | null
          ac_last_stage_at?: string | null
          ac_synced_at?: string | null
          campaign_id: string
          company?: string | null
          created_at?: string
          cw_first_contact_at?: string | null
          email?: string | null
          email_norm?: string | null
          extra?: NonNullable<Json>
          handled_by_human?: boolean
          handled_by_ia?: boolean
          ia_source?: string | null
          id?: string
          last_touch_at?: string | null
          match_method?: string | null
          matched_ac_deal_id?: string | null
          matched_chatwoot_contact_id?: number | null
          matched_contact_id?: string | null
          matched_opportunity_id?: string | null
          mrr_generated?: number
          name?: string | null
          notes?: string | null
          ops_contacted?: boolean
          ops_contacted_at?: string | null
          ops_contacted_by?: string | null
          ops_notes?: string | null
          phone?: string | null
          phone_digits?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          ac_last_stage?: string | null
          ac_last_stage_at?: string | null
          ac_synced_at?: string | null
          campaign_id?: string
          company?: string | null
          created_at?: string
          cw_first_contact_at?: string | null
          email?: string | null
          email_norm?: string | null
          extra?: NonNullable<Json>
          handled_by_human?: boolean
          handled_by_ia?: boolean
          ia_source?: string | null
          id?: string
          last_touch_at?: string | null
          match_method?: string | null
          matched_ac_deal_id?: string | null
          matched_chatwoot_contact_id?: number | null
          matched_contact_id?: string | null
          matched_opportunity_id?: string | null
          mrr_generated?: number
          name?: string | null
          notes?: string | null
          ops_contacted?: boolean
          ops_contacted_at?: string | null
          ops_contacted_by?: string | null
          ops_notes?: string | null
          phone?: string | null
          phone_digits?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_campaign_contacts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "sales_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_campaign_imports: {
        Row: {
          campaign_id: string
          created_at: string
          created_by: string | null
          error_message: string | null
          file_name: string | null
          id: string
          inserted_rows: number
          mapping: NonNullable<Json>
          skipped_rows: number
          status: string
          total_rows: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          file_name?: string | null
          id?: string
          inserted_rows?: number
          mapping?: NonNullable<Json>
          skipped_rows?: number
          status?: string
          total_rows?: number
        }
        Update: {
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          file_name?: string | null
          id?: string
          inserted_rows?: number
          mapping?: NonNullable<Json>
          skipped_rows?: number
          status?: string
          total_rows?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_campaign_imports_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "sales_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_campaign_snapshots: {
        Row: {
          campaign_id: string
          contacted: number
          conversions: number
          created_at: string
          created_by: string | null
          handled_by: string
          id: string
          meetings: number
          mrr_generated: number
          notes: string | null
          replies: number
          snapshot_date: string
          source: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          contacted?: number
          conversions?: number
          created_at?: string
          created_by?: string | null
          handled_by?: string
          id?: string
          meetings?: number
          mrr_generated?: number
          notes?: string | null
          replies?: number
          snapshot_date?: string
          source?: string
        }
        Update: {
          campaign_id?: string
          contacted?: number
          conversions?: number
          created_at?: string
          created_by?: string | null
          handled_by?: string
          id?: string
          meetings?: number
          mrr_generated?: number
          notes?: string | null
          replies?: number
          snapshot_date?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_campaign_snapshots_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "sales_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_campaigns: {
        Row: {
          area: string | null
          budget: number
          channel: string
          churn_rate: number | null
          created_at: string
          created_by: string | null
          custom_field_defs: NonNullable<Json>
          description: string | null
          end_date: string | null
          funnel_stages: NonNullable<Json>
          id: string
          name: string
          owner_id: string | null
          priority: number
          segment: string | null
          start_date: string | null
          status: string
          target_contacted: number
          target_conversions: number
          target_mrr: number
          target_replies: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          budget?: number
          channel?: string
          churn_rate?: number | null
          created_at?: string
          created_by?: string | null
          custom_field_defs?: NonNullable<Json>
          description?: string | null
          end_date?: string | null
          funnel_stages?: NonNullable<Json>
          id?: string
          name: string
          owner_id?: string | null
          priority?: number
          segment?: string | null
          start_date?: string | null
          status?: string
          target_contacted?: number
          target_conversions?: number
          target_mrr?: number
          target_replies?: number
          updated_at?: string
        }
        Update: {
          area?: string | null
          budget?: number
          channel?: string
          churn_rate?: number | null
          created_at?: string
          created_by?: string | null
          custom_field_defs?: NonNullable<Json>
          description?: string | null
          end_date?: string | null
          funnel_stages?: NonNullable<Json>
          id?: string
          name?: string
          owner_id?: string | null
          priority?: number
          segment?: string | null
          start_date?: string | null
          status?: string
          target_contacted?: number
          target_conversions?: number
          target_mrr?: number
          target_replies?: number
          updated_at?: string
        }
        Relationships: []
      }
      stripe_bpo_mrr_runs: {
        Row: {
          added_ativos: number
          added_mrr: number
          base_ativos: number
          base_mrr: number
          data: string
          details: NonNullable<Json>
          ran_at: string
          written_ativos: number
          written_mrr: number
        }
        ComputedFields: never
        Insert: {
          added_ativos?: number
          added_mrr?: number
          base_ativos: number
          base_mrr: number
          data: string
          details?: NonNullable<Json>
          ran_at?: string
          written_ativos: number
          written_mrr: number
        }
        Update: {
          added_ativos?: number
          added_mrr?: number
          base_ativos?: number
          base_mrr?: number
          data?: string
          details?: NonNullable<Json>
          ran_at?: string
          written_ativos?: number
          written_mrr?: number
        }
        Relationships: []
      }
      stripe_churn_events: {
        Row: {
          assigned_seller_id: string | null
          canceled_at: string
          cancellation_reason: string | null
          created_at: string
          customer_email: string | null
          id: string
          mrr_lost: number
          plan_name: string | null
          raw_event: Json | null
          source: string
          stripe_area: string | null
          stripe_customer_id: string | null
          stripe_price_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_seller_id?: string | null
          canceled_at: string
          cancellation_reason?: string | null
          created_at?: string
          customer_email?: string | null
          id?: string
          mrr_lost?: number
          plan_name?: string | null
          raw_event?: Json | null
          source?: string
          stripe_area?: string | null
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          assigned_seller_id?: string | null
          canceled_at?: string
          cancellation_reason?: string | null
          created_at?: string
          customer_email?: string | null
          id?: string
          mrr_lost?: number
          plan_name?: string | null
          raw_event?: Json | null
          source?: string
          stripe_area?: string | null
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      stripe_conversions: {
        Row: {
          area: string
          assigned_seller_id: string | null
          attribution_source: string | null
          conversion_type: string
          converted_at: string | null
          coupon_amount_off: number | null
          coupon_id: string | null
          coupon_name: string | null
          coupon_percent_off: number | null
          created_at: string
          customer_email: string | null
          delta_mrr: number | null
          discount_amount: number
          discount_duration: string | null
          discount_duration_in_months: number | null
          gross_amount: number | null
          id: string
          is_reactivation: boolean
          matched_contact_id: string | null
          matched_opportunity_id: string | null
          mrr: number
          mrr_net: number | null
          net_amount: number | null
          net_amount_source: string | null
          origem_cliente: string | null
          payment_checked_at: string | null
          payment_status: string
          plan_name: string | null
          previous_churn_at: string | null
          previous_conversion_id: string | null
          previous_mrr: number
          previous_price_id: string | null
          product_name: string | null
          promotion_code: string | null
          registered_at: string | null
          stripe_customer_id: string | null
          stripe_event_id: string | null
          stripe_invoice_id: string | null
          stripe_price_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string
          assigned_seller_id?: string | null
          attribution_source?: string | null
          conversion_type?: string
          converted_at?: string | null
          coupon_amount_off?: number | null
          coupon_id?: string | null
          coupon_name?: string | null
          coupon_percent_off?: number | null
          created_at?: string
          customer_email?: string | null
          delta_mrr?: never
          discount_amount?: number
          discount_duration?: string | null
          discount_duration_in_months?: number | null
          gross_amount?: number | null
          id?: string
          is_reactivation?: boolean
          matched_contact_id?: string | null
          matched_opportunity_id?: string | null
          mrr?: number
          mrr_net?: number | null
          net_amount?: number | null
          net_amount_source?: string | null
          origem_cliente?: string | null
          payment_checked_at?: string | null
          payment_status?: string
          plan_name?: string | null
          previous_churn_at?: string | null
          previous_conversion_id?: string | null
          previous_mrr?: number
          previous_price_id?: string | null
          product_name?: string | null
          promotion_code?: string | null
          registered_at?: string | null
          stripe_customer_id?: string | null
          stripe_event_id?: string | null
          stripe_invoice_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          area?: string
          assigned_seller_id?: string | null
          attribution_source?: string | null
          conversion_type?: string
          converted_at?: string | null
          coupon_amount_off?: number | null
          coupon_id?: string | null
          coupon_name?: string | null
          coupon_percent_off?: number | null
          created_at?: string
          customer_email?: string | null
          delta_mrr?: never
          discount_amount?: number
          discount_duration?: string | null
          discount_duration_in_months?: number | null
          gross_amount?: number | null
          id?: string
          is_reactivation?: boolean
          matched_contact_id?: string | null
          matched_opportunity_id?: string | null
          mrr?: number
          mrr_net?: number | null
          net_amount?: number | null
          net_amount_source?: string | null
          origem_cliente?: string | null
          payment_checked_at?: string | null
          payment_status?: string
          plan_name?: string | null
          previous_churn_at?: string | null
          previous_conversion_id?: string | null
          previous_mrr?: number
          previous_price_id?: string | null
          product_name?: string | null
          promotion_code?: string | null
          registered_at?: string | null
          stripe_customer_id?: string | null
          stripe_event_id?: string | null
          stripe_invoice_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stripe_conversions_previous_conversion_id_fkey"
            columns: ["previous_conversion_id"]
            isOneToOne: false
            referencedRelation: "stripe_conversions"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_events: {
        Row: {
          event_type: string
          id: string
          matched_opportunity_id: string | null
          payload: NonNullable<Json>
          processed_at: string
          result: string | null
          stripe_event_id: string
        }
        ComputedFields: never
        Insert: {
          event_type: string
          id?: string
          matched_opportunity_id?: string | null
          payload?: NonNullable<Json>
          processed_at?: string
          result?: string | null
          stripe_event_id: string
        }
        Update: {
          event_type?: string
          id?: string
          matched_opportunity_id?: string | null
          payload?: NonNullable<Json>
          processed_at?: string
          result?: string | null
          stripe_event_id?: string
        }
        Relationships: []
      }
      stripe_prices: {
        Row: {
          area: string | null
          commission_percent: number
          commission_product_id: string | null
          commission_value: number
          created_at: string
          id: string
          mrr: number
          plan_name: string
          price_id: string
          price_name: string
          product_name: string
          seller_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          commission_percent?: number
          commission_product_id?: string | null
          commission_value?: number
          created_at?: string
          id?: string
          mrr?: number
          plan_name: string
          price_id: string
          price_name?: string
          product_name: string
          seller_id?: string | null
          updated_at?: string
        }
        Update: {
          area?: string | null
          commission_percent?: number
          commission_product_id?: string | null
          commission_value?: number
          created_at?: string
          id?: string
          mrr?: number
          plan_name?: string
          price_id?: string
          price_name?: string
          product_name?: string
          seller_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stripe_prices_product_id_fkey"
            columns: ["commission_product_id"]
            isOneToOne: false
            referencedRelation: "commission_products"
            referencedColumns: ["id"]
          },
        ]
      }
      tactical_campaign_coupons: {
        Row: {
          coupon_id: string
          coupon_name: string | null
          created_at: string
          id: string
          is_campaign: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coupon_id: string
          coupon_name?: string | null
          created_at?: string
          id?: string
          is_campaign?: boolean
          updated_at?: string
        }
        Update: {
          coupon_id?: string
          coupon_name?: string | null
          created_at?: string
          id?: string
          is_campaign?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      tactical_campaign_manual_links: {
        Row: {
          activation_date: string
          coupon_id: string | null
          created_at: string
          created_by: string | null
          email_norm: string
          id: string
          is_campaign: boolean
          note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activation_date: string
          coupon_id?: string | null
          created_at?: string
          created_by?: string | null
          email_norm: string
          id?: string
          is_campaign?: boolean
          note?: string | null
          updated_at?: string
        }
        Update: {
          activation_date?: string
          coupon_id?: string | null
          created_at?: string
          created_by?: string | null
          email_norm?: string
          id?: string
          is_campaign?: boolean
          note?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tactical_goals: {
        Row: {
          created_at: string
          created_by: string | null
          daily_target: number
          derived_from_goal_id: string | null
          id: string
          metric_id: string
          period_end: string
          period_start: string
          team_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          daily_target?: number
          derived_from_goal_id?: string | null
          id?: string
          metric_id: string
          period_end: string
          period_start: string
          team_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          daily_target?: number
          derived_from_goal_id?: string | null
          id?: string
          metric_id?: string
          period_end?: string
          period_start?: string
          team_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tactical_goals_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "tactical_metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tactical_goals_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      tactical_lowtouch_areas: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          label: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          label: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          updated_at?: string
        }
        Relationships: []
      }
      tactical_manual_entries: {
        Row: {
          created_at: string
          entry_date: string
          entry_kind: string
          id: string
          metric_id: string
          mrr_value: number
          note: string | null
          origem_cliente: string
          reason_id: string | null
          recovery_channel: string | null
          updated_at: string
          user_id: string
          value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_date?: string
          entry_kind?: string
          id?: string
          metric_id: string
          mrr_value?: number
          note?: string | null
          origem_cliente?: string
          reason_id?: string | null
          recovery_channel?: string | null
          updated_at?: string
          user_id: string
          value?: number
        }
        Update: {
          created_at?: string
          entry_date?: string
          entry_kind?: string
          id?: string
          metric_id?: string
          mrr_value?: number
          note?: string | null
          origem_cliente?: string
          reason_id?: string | null
          recovery_channel?: string | null
          updated_at?: string
          user_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "tactical_manual_entries_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "tactical_metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tactical_manual_entries_reason_id_fkey"
            columns: ["reason_id"]
            isOneToOne: false
            referencedRelation: "tactical_recovery_reasons"
            referencedColumns: ["id"]
          },
        ]
      }
      tactical_metrics: {
        Row: {
          activity_type: string | null
          created_at: string
          id: string
          is_active: boolean
          key: string
          label: string
          sort_order: number
          source: string
          team_id: string | null
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activity_type?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          key: string
          label: string
          sort_order?: number
          source: string
          team_id?: string | null
          unit?: string
          updated_at?: string
        }
        Update: {
          activity_type?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          key?: string
          label?: string
          sort_order?: number
          source?: string
          team_id?: string | null
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tactical_metrics_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      tactical_realized_overrides: {
        Row: {
          created_at: string
          created_by: string | null
          data: string
          id: string
          metric_key: string
          mrr: number
          origem: string
          qtd: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          data: string
          id?: string
          metric_key: string
          mrr?: number
          origem?: string
          qtd?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data?: string
          id?: string
          metric_key?: string
          mrr?: number
          origem?: string
          qtd?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      tactical_recoveries: {
        Row: {
          created_at: string
          created_by: string
          customer_email: string | null
          customer_name: string | null
          entry_kind: string
          id: string
          mrr: number
          note: string | null
          origem_cliente: string
          plan_name: string | null
          price: number
          reason_id: string | null
          recovered_at: string
          recovery_channel: string
          seller_id: string | null
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          customer_email?: string | null
          customer_name?: string | null
          entry_kind?: string
          id?: string
          mrr?: number
          note?: string | null
          origem_cliente?: string
          plan_name?: string | null
          price?: number
          reason_id?: string | null
          recovered_at?: string
          recovery_channel?: string
          seller_id?: string | null
          source?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          customer_email?: string | null
          customer_name?: string | null
          entry_kind?: string
          id?: string
          mrr?: number
          note?: string | null
          origem_cliente?: string
          plan_name?: string | null
          price?: number
          reason_id?: string | null
          recovered_at?: string
          recovery_channel?: string
          seller_id?: string | null
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tactical_recoveries_reason_id_fkey"
            columns: ["reason_id"]
            isOneToOne: false
            referencedRelation: "tactical_recovery_reasons"
            referencedColumns: ["id"]
          },
        ]
      }
      tactical_recovery_reasons: {
        Row: {
          active: boolean
          channel: string
          created_at: string
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          channel?: string
          created_at?: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          active?: boolean
          channel?: string
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      tactical_stripe_daily_backup: {
        Row: {
          captured_at: string
          created_at: string
          data: string
          id: string
          metric_key: string
          mrr: number
          qtd: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          created_at?: string
          data: string
          id?: string
          metric_key: string
          mrr?: number
          qtd?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          captured_at?: string
          created_at?: string
          data?: string
          id?: string
          metric_key?: string
          mrr?: number
          qtd?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      tags: {
        Row: {
          color: string
          created_at: string
          description: string | null
          id: string
          is_system: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          description?: string | null
          id?: string
          is_system?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      team_members: {
        Row: {
          created_at: string
          id: string
          role_in_team: string
          team_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role_in_team?: string
          team_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role_in_team?: string
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          stripe_area: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          stripe_area?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          stripe_area?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tpv_monthly: {
        Row: {
          client_id: string
          created_at: string
          id: string
          reference_month: string
          sync_status: string
          synced_at: string | null
          tpv_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          reference_month: string
          sync_status?: string
          synced_at?: string | null
          tpv_amount?: number
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          reference_month?: string
          sync_status?: string
          synced_at?: string | null
          tpv_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tpv_monthly_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "discount_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      tv_display_links: {
        Row: {
          area: string
          created_at: string
          id: string
          is_active: boolean
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area: string
          created_at?: string
          id?: string
          is_active?: boolean
          token: string
          updated_at?: string
        }
        Update: {
          area?: string
          created_at?: string
          id?: string
          is_active?: boolean
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_access_levels: {
        Row: {
          access_level_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_level_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          access_level_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_access_levels_access_level_id_fkey"
            columns: ["access_level_id"]
            isOneToOne: false
            referencedRelation: "access_levels"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      weekly_report_notes: {
        Row: {
          actions: string
          highlights: string
          risks: string
          updated_at: string
          updated_by: string | null
          week_start: string
        }
        ComputedFields: never
        Insert: {
          actions?: string
          highlights?: string
          risks?: string
          updated_at?: string
          updated_by?: string | null
          week_start: string
        }
        Update: {
          actions?: string
          highlights?: string
          risks?: string
          updated_at?: string
          updated_by?: string | null
          week_start?: string
        }
        Relationships: []
      }
    }
    Views: {
      metas_ativos_ingest_status: {
        Row: {
          ativos: number | null
          ativos_4blue: number | null
          ativos_sem_email: number | null
          ativos_yampa: number | null
          cancelados: number | null
          coletado_em: string | null
          data_execucao: string | null
          data_snapshot: string | null
          emails_distintos: number | null
          mrr_ativos: number | null
          trials: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      metas_churn_status: {
        Row: {
          churns: number | null
          com_reason: number | null
          inadimplencia: number | null
          mes_ref: string | null
          mes_ref_data: string | null
          mrr_4blue: number | null
          mrr_total: number | null
          mrr_yampa: number | null
          qtd_4blue: number | null
          qtd_yampa: number | null
          revertidos: number | null
          sem_email: number | null
          ultima_extracao: string | null
          voluntario: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      metas_daily_delta: {
        Row: {
          area: string | null
          classificacao: string | null
          data: string | null
          dias_desde_snapshot_anterior: number | null
          mes_ref: string | null
          mrr_dia: number | null
          mrr_mtd: number | null
          qtd_dia: number | null
          qtd_mtd: number | null
          vendedor: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      metas_novos_pagantes_delta: {
        Row: {
          area: string | null
          classificacao: string | null
          data: string | null
          fonte: string | null
          mes_ref: string | null
          mrr_dia: number | null
          mrr_mtd: number | null
          qtd_dia: number | null
          qtd_mtd: number | null
          tipo_snapshot: string | null
          vendedor: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      metas_ranking_vendas_dia: {
        Row: {
          area: string | null
          bucket: string | null
          coorte: string | null
          data_extracao: string | null
          mes_ref: string | null
          mrr_mtd: number | null
          qtd_mtd: number | null
          team_id: string | null
          user_id: string | null
          vendedor: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "metas_de_para_price_id_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metas_de_para_price_id_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      metas_ranking_vendedor: {
        Row: {
          area: string | null
          classificacao: string | null
          corte: string | null
          mes_ref: string | null
          mrr_mtd: number | null
          qtd_mtd: number | null
          team_id: string | null
          user_id: string | null
          vendedor: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "metas_de_para_price_id_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metas_de_para_price_id_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      metas_trials_bucket_daily: {
        Row: {
          bucket: string | null
          corte: string | null
          mes_ref: string | null
          mrr_mtd: number | null
          qtd_mtd: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      apply_commission_from_stripe: {
        Args: { p_stripe_id: string }
        Returns: string
      }
      apply_commissions_from_metabase: {
        Args: { p_month?: string }
        Returns: Json
      }
      apply_commissions_from_stripe_range: {
        Args: { p_from?: string; p_to?: string }
        Returns: Json
      }
      ativos_ingest_secret_ok: { Args: { p_secret: string }; Returns: boolean }
      calculate_discount: {
        Args: {
          p_base_price: number
          p_embedded_value: number
          p_plan_type: Database["public"]["Enums"]["discount_plan_type"]
          p_tpv: number
        }
        Returns: Json
      }
      campaign_cohort_curve: {
        Args: { p_campaign_id: string }
        Returns: {
          active_count: number
          month_offset: number
          mrr_total: number
        }[]
      }
      campaign_cohort_mrr_by_month: {
        Args: { p_campaign_id: string }
        Returns: {
          email_norm: string
          mrr: number
          source: string
          year_month: string
        }[]
      }
      campaign_cohort_refresh: {
        Args: { p_campaign_id: string }
        Returns: Json
      }
      campaign_cohort_stripe_fill: {
        Args: { p_campaign_id: string }
        Returns: Json
      }
      chatwoot_client_word_counts: {
        Args: {
          p_from: string
          p_inbox?: string
          p_limit?: number
          p_to: string
        }
        Returns: {
          conversations: number
          occurrences: number
          term: string
        }[]
      }
      churn_analysis_cases: {
        Args: { p_from: string; p_to: string }
        Returns: {
          company_id: number
          cs_name: string
          cs_user_id: string
          data_pedido: string
          data_ref: string
          descricao: string
          desfecho: string
          dias_atraso: number
          email: string
          engagement_band: string
          final_vigencia: string
          future_churn_at: string
          id: string
          industry: string
          inicio_vigencia: string
          motivo: string
          mrr: number
          mrr_atual: number
          origem_cliente: string
          phone: string
          plano: string
          recovery_channel: string
          recuperado_em: string
          segmento: string
          tenure_days: number
          tipo: string
        }[]
      }
      classify_stripe_conversion: {
        Args: {
          p_customer_id: string
          p_email: string
          p_mrr: number
          p_price_id: string
          p_self_id?: string
        }
        Returns: {
          conversion_type: string
          previous_conversion_id: string
          previous_mrr: number
          previous_price_id: string
        }[]
      }
      classify_stripe_conversion_at: {
        Args: {
          p_at: string
          p_customer_id: string
          p_email: string
          p_evidence_until?: string
          p_mrr: number
          p_price_id: string
          p_self_id?: string
        }
        Returns: {
          conversion_type: string
          evidence: string
          is_reactivation: boolean
          previous_conversion_id: string
          previous_mrr: number
          previous_price_id: string
        }[]
      }
      close_ativos_pagantes_month: { Args: { p_month?: string }; Returns: Json }
      commercial_4blue_recovery_eligible: {
        Args: {
          p_before: string
          p_mrr: number
          p_plan: string
          p_return: string
        }
        Returns: boolean
      }
      commercial_origin_cohort_mrr: {
        Args: { p_year: number }
        Returns: {
          email: string
          mrr: number
          year_month: string
        }[]
      }
      commercial_origin_plan_sales: {
        Args: { p_year: number }
        Returns: {
          email: string
          kind: string
          mrr: number
          origin_source: string
          plan: string
          sale_date: string
        }[]
      }
      commercial_origin_sales: {
        Args: { p_year: number }
        Returns: {
          email: string
          kind: string
          mrr: number
          origin_source: string
          sale_date: string
        }[]
      }
      commission_month_locked: { Args: { p_month: string }; Returns: boolean }
      cs_match_rules: {
        Args: { p_attrs: Json; p_rules: Json }
        Returns: boolean
      }
      cs_portfolio_refresh: { Args: Record<PropertyKey, never>; Returns: Json }
      cs_product_usage_import: {
        Args: { p_reference_date: string; p_rows: Json }
        Returns: number
      }
      cs_segment_preview: {
        Args: { p_rules: Json }
        Returns: {
          client_count: number
          mrr_total: number
        }[]
      }
      cs_snapshot_base: {
        Args: Record<PropertyKey, never>
        Returns: {
          area: string
          data_inicio: string
          email: string
          gateway: string
          mrr: number
          nome_oferta: string
          origem_cliente: string
          plano: string
          previous_mrr: number
          recorrencia_pagamento: string
          snapshot: string
          stripe_price_id: string
          tenure_days: number
        }[]
      }
      fill_snapshot_gaps: {
        Args: { p_from?: string; p_to?: string }
        Returns: Json
      }
      generate_commission_clawbacks: {
        Args: { p_dry_run?: boolean; p_from?: string; p_to?: string }
        Returns: Json
      }
      get_chatwoot_labels: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_internal_user: { Args: { _user_id: string }; Returns: boolean }
      is_tatico_or_admin: { Args: { _user_id: string }; Returns: boolean }
      metabase_campaign_entries_monthly: {
        Args: { p_as_of: string; p_year: number }
        Returns: {
          customers: number
          mrr: number
          snapshot_date: string
          year_month: string
        }[]
      }
      normalize_phone_digits: { Args: { p_phone: string }; Returns: string }
      origin_daily_shares: {
        Args: { p_from: string; p_to: string }
        Returns: {
          classificacao: string
          data: string
          mrr_mtd: number
          origem_cliente: string
          qtd_mtd: number
        }[]
      }
      origin_monthly_realized: {
        Args: { p_as_of: string; p_from: string; p_to: string }
        Returns: {
          classificacao: string
          kind: string
          mrr: number
          origem: string
          qtd: number
          status: string
          year_month: string
        }[]
      }
      publish_service_pricing: { Args: { p_version: Json }; Returns: Json }
      reconciled_conversion_kind: {
        Args: {
          p_mrr: number
          p_official: string
          p_previous: number
          p_reactivation: boolean
        }
        Returns: string
      }
      refresh_metabase_monthly_agg: {
        Args: { p_from: string; p_to: string }
        Returns: number
      }
      resolve_stripe_seller:
        | {
            Args: { p_at?: string; p_customer_id: string; p_email: string }
            Returns: {
              seller_id: string
              source: string
            }[]
          }
        | {
            Args: {
              p_at?: string
              p_customer_id: string
              p_email: string
              p_price_id?: string
            }
            Returns: {
              seller_id: string
              source: string
            }[]
          }
      scc_compute_first_contact_for: {
        Args: { p_email: string; p_phone: string }
        Returns: string
      }
      scc_compute_tag_funnel: {
        Args: { p_campaign_id: string }
        Returns: {
          contact_count: number
          contact_ids: string[]
          mrr_total: number
          stage_id: string
        }[]
      }
      scc_list_campaign_tags: {
        Args: { p_campaign_id: string }
        Returns: {
          tag: string
          usage_count: number
        }[]
      }
      scc_refresh_first_contact: {
        Args: { p_campaign_id: string }
        Returns: number
      }
      tactical_campaign_match_gaps: {
        Args: { p_from: string; p_to: string }
        Returns: {
          activation_date: string
          classification: string
          converted_at: string
          coupon_id: string
          coupon_name: string
          email: string
          gap_type: string
          manual_is_campaign: boolean
          mrr: number
        }[]
      }
      tactical_customer_upsell_actual: {
        Args: { p_as_of: string; p_from: string; p_to: string }
        Returns: {
          activation_date: string
          customers: number
          mrr: number
          snapshot_date: string
        }[]
      }
      tactical_weekly_mrr_actual: {
        Args: { p_as_of: string; p_from: string; p_to: string }
        Returns: {
          activation_date: string
          classification: string
          customers: number
          is_campaign: boolean
          mrr: number
          origin: string
          snapshot_date: string
        }[]
      }
      validate_stripe_net_amount: { Args: { p_id: string }; Returns: string[] }
      validate_stripe_net_amount_range: {
        Args: { p_from?: string; p_to?: string }
        Returns: Json
      }
    }
    Enums: {
      activity_type:
        | "mensagem_enviada"
        | "resposta_recebida"
        | "call_realizada"
        | "reuniao_executada"
        | "whatsapp"
        | "proposta"
        | "chatwoot_status_change"
      app_role: "admin" | "seller" | "tatico"
      attribution_model: "first_click" | "last_click"
      commission_conversion_status:
        | "calculated"
        | "pending_mapping"
        | "manual_override"
        | "ignored"
      commission_import_status: "draft" | "committed"
      commission_payment_type:
        | "mensal"
        | "anual_avista"
        | "anual_mensalizado"
        | "setup"
      commission_status: "provisioned" | "paid" | "reversed"
      commission_type: "earned" | "clawback"
      discount_plan_type: "software" | "consultoria_bpo"
      lead_origin:
        | "freetrial"
        | "cursos"
        | "outbound"
        | "campanhas"
        | "base"
        | "campanhas_marketing"
        | "campanhas_base"
      lead_stage:
        | "novo_lead"
        | "contato_realizado"
        | "diagnostico"
        | "proposta_enviada"
        | "negociacao"
        | "fechado_won"
        | "perdido"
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
    Enums: {
      activity_type: [
        "mensagem_enviada",
        "resposta_recebida",
        "call_realizada",
        "reuniao_executada",
        "whatsapp",
        "proposta",
        "chatwoot_status_change",
      ],
      app_role: ["admin", "seller", "tatico"],
      attribution_model: ["first_click", "last_click"],
      commission_conversion_status: [
        "calculated",
        "pending_mapping",
        "manual_override",
        "ignored",
      ],
      commission_import_status: ["draft", "committed"],
      commission_payment_type: [
        "mensal",
        "anual_avista",
        "anual_mensalizado",
        "setup",
      ],
      commission_status: ["provisioned", "paid", "reversed"],
      commission_type: ["earned", "clawback"],
      discount_plan_type: ["software", "consultoria_bpo"],
      lead_origin: [
        "freetrial",
        "cursos",
        "outbound",
        "campanhas",
        "base",
        "campanhas_marketing",
        "campanhas_base",
      ],
      lead_stage: [
        "novo_lead",
        "contato_realizado",
        "diagnostico",
        "proposta_enviada",
        "negociacao",
        "fechado_won",
        "perdido",
      ],
    },
  },
} as const
