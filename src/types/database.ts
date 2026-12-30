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
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          after_data: Json | null
          before_data: Json | null
          branch_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: number
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          branch_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: never
          organization_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          branch_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: never
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_organization_id_branch_id_fkey"
            columns: ["organization_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "audit_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      branch_memberships: {
        Row: {
          branch_id: string
          can_read: boolean
          can_write: boolean
          created_at: string
          organization_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          can_read?: boolean
          can_write?: boolean
          created_at?: string
          organization_id: string
          user_id: string
        }
        Update: {
          branch_id?: string
          can_read?: boolean
          can_write?: boolean
          created_at?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "branch_memberships_organization_id_branch_id_fkey"
            columns: ["organization_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      branches: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          opportunity_rate: number | null
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          opportunity_rate?: number | null
          organization_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          opportunity_rate?: number | null
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "branches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_rules: {
        Row: {
          beneficiary_role: string
          branch_id: string | null
          calculation_basis: string
          calculation_type: string
          created_at: string
          created_by: string | null
          effective_from: string
          effective_until: string | null
          id: string
          is_active: boolean
          organization_id: string
          rate: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          beneficiary_role: string
          branch_id?: string | null
          calculation_basis?: string
          calculation_type?: string
          created_at?: string
          created_by?: string | null
          effective_from?: string
          effective_until?: string | null
          id?: string
          is_active?: boolean
          organization_id: string
          rate: number
          updated_at?: string
        }
        Update: {
          beneficiary_role?: string
          branch_id?: string | null
          calculation_basis?: string
          calculation_type?: string
          created_at?: string
          created_by?: string | null
          effective_from?: string
          effective_until?: string | null
          id?: string
          is_active?: boolean
          organization_id?: string
          rate?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_rules_organization_id_branch_id_fkey"
            columns: ["organization_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "commission_rules_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      commissions: {
        Row: {
          amount: number
          approved_at: string | null
          base_amount: number
          beneficiary_role: string
          beneficiary_user_id: string
          branch_id: string
          calculation_basis: string
          created_at: string
          created_by: string | null
          earned_at: string
          id: string
          notes: string | null
          organization_id: string
          paid_at: string | null
          rate: number
          rule_id: string | null
          sale_id: string
          status: string
          updated_at: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          approved_at?: string | null
          base_amount: number
          beneficiary_role: string
          beneficiary_user_id: string
          branch_id: string
          calculation_basis: string
          created_at?: string
          created_by?: string | null
          earned_at?: string
          id?: string
          notes?: string | null
          organization_id: string
          paid_at?: string | null
          rate: number
          rule_id?: string | null
          sale_id: string
          status?: string
          updated_at?: string
          vehicle_id: string
        }
        Update: {
          amount?: number
          approved_at?: string | null
          base_amount?: number
          beneficiary_role?: string
          beneficiary_user_id?: string
          branch_id?: string
          calculation_basis?: string
          created_at?: string
          created_by?: string | null
          earned_at?: string
          id?: string
          notes?: string | null
          organization_id?: string
          paid_at?: string | null
          rate?: number
          rule_id?: string | null
          sale_id?: string
          status?: string
          updated_at?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "commissions_organization_id_branch_id_fkey"
            columns: ["organization_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "commissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "commission_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          branch_id: string | null
          bucket_id: string
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: Database["public"]["Enums"]["document_entity"]
          file_name: string
          id: string
          mime_type: string
          object_path: string
          organization_id: string
          size_bytes: number
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          bucket_id?: string
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type: Database["public"]["Enums"]["document_entity"]
          file_name: string
          id?: string
          mime_type: string
          object_path: string
          organization_id: string
          size_bytes: number
        }
        Update: {
          branch_id?: string | null
          bucket_id?: string
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: Database["public"]["Enums"]["document_entity"]
          file_name?: string
          id?: string
          mime_type?: string
          object_path?: string
          organization_id?: string
          size_bytes?: number
        }
        Relationships: [
          {
            foreignKeyName: "documents_organization_id_branch_id_fkey"
            columns: ["organization_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_categories: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          is_system: boolean
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_system?: boolean
          name: string
          organization_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_system?: boolean
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          amount_paid: number
          branch_id: string
          category_id: string | null
          created_at: string
          created_by: string | null
          description: string
          due_date: string | null
          expense_date: string
          id: string
          incurred_at: string | null
          is_vehicle_direct: boolean
          organization_id: string
          paid_at: string | null
          planned_at: string | null
          reversal_reason: string | null
          reversed_at: string | null
          status: Database["public"]["Enums"]["expense_status"]
          updated_at: string
          vehicle_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          amount_paid?: number
          branch_id: string
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          due_date?: string | null
          expense_date?: string
          id?: string
          incurred_at?: string | null
          is_vehicle_direct?: boolean
          organization_id: string
          paid_at?: string | null
          planned_at?: string | null
          reversal_reason?: string | null
          reversed_at?: string | null
          status?: Database["public"]["Enums"]["expense_status"]
          updated_at?: string
          vehicle_id?: string | null
        }
        Update: {
          amount?: number
          amount_paid?: number
          branch_id?: string
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          due_date?: string | null
          expense_date?: string
          id?: string
          incurred_at?: string | null
          is_vehicle_direct?: boolean
          organization_id?: string
          paid_at?: string | null
          planned_at?: string | null
          reversal_reason?: string | null
          reversed_at?: string | null
          status?: Database["public"]["Enums"]["expense_status"]
          updated_at?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "expense_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_organization_id_branch_id_fkey"
            columns: ["organization_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "expenses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_transactions: {
        Row: {
          amount: number
          branch_id: string
          commission_id: string | null
          created_at: string
          created_by: string | null
          description: string
          direction: string
          expense_id: string | null
          id: string
          idempotency_key: string | null
          kind: Database["public"]["Enums"]["transaction_kind"]
          metadata: NonNullable<Json>
          occurred_at: string
          organization_id: string
          receipt_id: string | null
          sale_id: string | null
          vehicle_id: string | null
          warranty_claim_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          branch_id: string
          commission_id?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          direction: string
          expense_id?: string | null
          id?: string
          idempotency_key?: string | null
          kind: Database["public"]["Enums"]["transaction_kind"]
          metadata?: NonNullable<Json>
          occurred_at?: string
          organization_id: string
          receipt_id?: string | null
          sale_id?: string | null
          vehicle_id?: string | null
          warranty_claim_id?: string | null
        }
        Update: {
          amount?: number
          branch_id?: string
          commission_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          direction?: string
          expense_id?: string | null
          id?: string
          idempotency_key?: string | null
          kind?: Database["public"]["Enums"]["transaction_kind"]
          metadata?: NonNullable<Json>
          occurred_at?: string
          organization_id?: string
          receipt_id?: string | null
          sale_id?: string | null
          vehicle_id?: string | null
          warranty_claim_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "financial_transactions_commission_id_fkey"
            columns: ["commission_id"]
            isOneToOne: false
            referencedRelation: "commissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_organization_id_branch_id_fkey"
            columns: ["organization_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "financial_transactions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "sale_receipts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_warranty_claim_id_fkey"
            columns: ["warranty_claim_id"]
            isOneToOne: false
            referencedRelation: "warranty_claims"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_memberships: {
        Row: {
          created_at: string
          is_active: boolean
          organization_id: string
          role: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_active?: boolean
          organization_id: string
          role?: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          is_active?: boolean
          organization_id?: string
          role?: Database["public"]["Enums"]["org_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          opportunity_rate: number
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          opportunity_rate?: number
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          opportunity_rate?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      sale_receipts: {
        Row: {
          amount: number
          branch_id: string
          classification: string
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          organization_id: string
          received_at: string
          sale_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          branch_id: string
          classification?: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          received_at?: string
          sale_id: string
        }
        Update: {
          amount?: number
          branch_id?: string
          classification?: string
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          received_at?: string
          sale_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_receipts_organization_id_branch_id_fkey"
            columns: ["organization_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "sale_receipts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_receipts_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          branch_id: string
          cancellation_reason: string | null
          cancelled_at: string | null
          created_at: string
          created_by: string | null
          customer_name: string | null
          delivery_date: string | null
          gross_amount: number
          id: string
          notes: string | null
          organization_id: string
          sale_date: string
          status: Database["public"]["Enums"]["sale_status"]
          variable_costs: number
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_name?: string | null
          delivery_date?: string | null
          gross_amount: number
          id?: string
          notes?: string | null
          organization_id: string
          sale_date?: string
          status?: Database["public"]["Enums"]["sale_status"]
          variable_costs?: number
          vehicle_id: string
        }
        Update: {
          branch_id?: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_name?: string | null
          delivery_date?: string | null
          gross_amount?: number
          id?: string
          notes?: string | null
          organization_id?: string
          sale_date?: string
          status?: Database["public"]["Enums"]["sale_status"]
          variable_costs?: number
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_organization_id_branch_id_fkey"
            columns: ["organization_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "sales_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_branch_transfers: {
        Row: {
          created_at: string
          from_branch_id: string
          id: string
          notes: string | null
          organization_id: string
          to_branch_id: string
          transfer_open_expenses: boolean
          transferred_by: string | null
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_branch_id: string
          id?: string
          notes?: string | null
          organization_id: string
          to_branch_id: string
          transfer_open_expenses?: boolean
          transferred_by?: string | null
          vehicle_id: string
        }
        Update: {
          created_at?: string
          from_branch_id?: string
          id?: string
          notes?: string | null
          organization_id?: string
          to_branch_id?: string
          transfer_open_expenses?: boolean
          transferred_by?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_branch_transfers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_branch_transfers_organization_id_from_branch_id_fkey"
            columns: ["organization_id", "from_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "vehicle_branch_transfers_organization_id_to_branch_id_fkey"
            columns: ["organization_id", "to_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "vehicle_branch_transfers_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_checklists: {
        Row: {
          branch_id: string
          checked_at: string | null
          checked_by: string | null
          created_at: string
          evidence_document_id: string | null
          id: string
          inspection_id: string
          item_key: string
          item_label: string
          notes: string | null
          organization_id: string
          status: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          checked_at?: string | null
          checked_by?: string | null
          created_at?: string
          evidence_document_id?: string | null
          id?: string
          inspection_id?: string
          item_key: string
          item_label: string
          notes?: string | null
          organization_id: string
          status?: string
          vehicle_id: string
        }
        Update: {
          branch_id?: string
          checked_at?: string | null
          checked_by?: string | null
          created_at?: string
          evidence_document_id?: string | null
          id?: string
          inspection_id?: string
          item_key?: string
          item_label?: string
          notes?: string | null
          organization_id?: string
          status?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_checklists_evidence_document_id_fkey"
            columns: ["evidence_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_checklists_organization_id_branch_id_fkey"
            columns: ["organization_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "vehicle_checklists_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicle_checklists_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          acquisition_amount: number
          acquisition_date: string
          branch_id: string
          brand: string
          color: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          fipe_value: number | null
          id: string
          internal_code: string
          is_repasse: boolean
          model: string
          model_year: number | null
          notes: string | null
          organization_id: string
          plate: string | null
          status: Database["public"]["Enums"]["vehicle_status"]
          target_margin: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acquisition_amount: number
          acquisition_date?: string
          branch_id: string
          brand: string
          color?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          fipe_value?: number | null
          id?: string
          internal_code: string
          is_repasse?: boolean
          model: string
          model_year?: number | null
          notes?: string | null
          organization_id: string
          plate?: string | null
          status?: Database["public"]["Enums"]["vehicle_status"]
          target_margin?: number | null
          updated_at?: string
        }
        Update: {
          acquisition_amount?: number
          acquisition_date?: string
          branch_id?: string
          brand?: string
          color?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          fipe_value?: number | null
          id?: string
          internal_code?: string
          is_repasse?: boolean
          model?: string
          model_year?: number | null
          notes?: string | null
          organization_id?: string
          plate?: string | null
          status?: Database["public"]["Enums"]["vehicle_status"]
          target_margin?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_organization_id_branch_id_fkey"
            columns: ["organization_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "vehicles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      warranty_claims: {
        Row: {
          branch_id: string
          claim_number: string
          created_at: string
          created_by: string | null
          diagnosis: string | null
          id: string
          issue_description: string
          labor_cost: number
          legal_window_end: string | null
          opened_at: string
          organization_id: string
          other_cost: number
          parts_cost: number
          reported_at: string
          resolution: string | null
          resolved_at: string | null
          sale_id: string | null
          status: string
          supplier_name: string | null
          total_cost: number | null
          updated_at: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          claim_number: string
          created_at?: string
          created_by?: string | null
          diagnosis?: string | null
          id?: string
          issue_description: string
          labor_cost?: number
          legal_window_end?: string | null
          opened_at?: string
          organization_id: string
          other_cost?: number
          parts_cost?: number
          reported_at?: string
          resolution?: string | null
          resolved_at?: string | null
          sale_id?: string | null
          status?: string
          supplier_name?: string | null
          total_cost?: never
          updated_at?: string
          vehicle_id: string
        }
        Update: {
          branch_id?: string
          claim_number?: string
          created_at?: string
          created_by?: string | null
          diagnosis?: string | null
          id?: string
          issue_description?: string
          labor_cost?: number
          legal_window_end?: string | null
          opened_at?: string
          organization_id?: string
          other_cost?: number
          parts_cost?: number
          reported_at?: string
          resolution?: string | null
          resolved_at?: string | null
          sale_id?: string | null
          status?: string
          supplier_name?: string | null
          total_cost?: never
          updated_at?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "warranty_claims_organization_id_branch_id_fkey"
            columns: ["organization_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "warranty_claims_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranty_claims_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranty_claims_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      bootstrap_organization: {
        Args: { p_branch_name?: string; p_name: string; p_slug: string }
        Returns: Json
      }
      can_access_branch: {
        Args: { p_branch: string; p_org: string; p_write?: boolean }
        Returns: boolean
      }
      can_access_storage_path: {
        Args: { p_name: string; p_write?: boolean }
        Returns: boolean
      }
      cancel_sale: {
        Args: { p_reason: string; p_sale_id: string }
        Returns: undefined
      }
      create_commission_snapshot: {
        Args: {
          p_beneficiary_role: string
          p_beneficiary_user_id: string
          p_rule_id: string
          p_sale_id: string
        }
        Returns: string
      }
      delete_vehicle_if_unlinked: {
        Args: { p_vehicle_id: string }
        Returns: undefined
      }
      has_org_role: {
        Args: {
          p_org: string
          p_roles: Database["public"]["Enums"]["org_role"][]
        }
        Returns: boolean
      }
      is_org_member: { Args: { p_org: string }; Returns: boolean }
      manage_org_member: {
        Args: {
          p_active: boolean
          p_org: string
          p_role: Database["public"]["Enums"]["org_role"]
          p_user: string
        }
        Returns: undefined
      }
      mark_expense_incurred: {
        Args: { p_expense_id: string }
        Returns: undefined
      }
      pay_commission: { Args: { p_commission_id: string }; Returns: string }
      record_expense_payment: {
        Args: {
          p_amount: number
          p_expense_id: string
          p_idempotency_key: string
        }
        Returns: string
      }
      record_sale: {
        Args: {
          p_customer_name?: string
          p_gross_amount: number
          p_sale_date: string
          p_variable_costs?: number
          p_vehicle_id: string
        }
        Returns: string
      }
      record_sale_receipt: {
        Args: {
          p_amount: number
          p_classification?: string
          p_notes?: string
          p_sale_id: string
        }
        Returns: string
      }
      record_sale_with_delivery: {
        Args: {
          p_customer_name?: string
          p_delivery_date: string
          p_gross_amount: number
          p_sale_date: string
          p_variable_costs?: number
          p_vehicle_id: string
        }
        Returns: string
      }
      reverse_expense: {
        Args: { p_expense_id: string; p_reason: string }
        Returns: string
      }
      transfer_vehicle_branch: {
        Args: {
          p_notes?: string
          p_target_branch_id: string
          p_transfer_open_expenses?: boolean
          p_vehicle_id: string
        }
        Returns: string
      }
    }
    Enums: {
      document_entity: "vehicle" | "expense" | "sale" | "organization"
      expense_status:
        | "planned"
        | "incurred"
        | "paid"
        | "reversed"
        | "partially_paid"
      org_role:
        | "owner"
        | "admin"
        | "manager"
        | "finance"
        | "sales"
        | "viewer"
        | "capturer"
        | "workshop"
      sale_status: "confirmed" | "cancelled"
      transaction_kind:
        | "acquisition"
        | "expense_payment"
        | "sale_receipt"
        | "refund"
        | "reversal"
        | "opening_balance"
        | "transfer"
        | "retorno_bancario"
        | "consorcio"
        | "warranty_cost"
        | "commission_payment"
      vehicle_status:
        | "preparation"
        | "available"
        | "reserved"
        | "sold"
        | "transferred"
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
      document_entity: ["vehicle", "expense", "sale", "organization"],
      expense_status: [
        "planned",
        "incurred",
        "paid",
        "reversed",
        "partially_paid",
      ],
      org_role: [
        "owner",
        "admin",
        "manager",
        "finance",
        "sales",
        "viewer",
        "capturer",
        "workshop",
      ],
      sale_status: ["confirmed", "cancelled"],
      transaction_kind: [
        "acquisition",
        "expense_payment",
        "sale_receipt",
        "refund",
        "reversal",
        "opening_balance",
        "transfer",
        "retorno_bancario",
        "consorcio",
        "warranty_cost",
        "commission_payment",
      ],
      vehicle_status: [
        "preparation",
        "available",
        "reserved",
        "sold",
        "transferred",
      ],
    },
  },
} as const

// Application-facing aliases. Database above is generated from the live Supabase schema.
export type UUID = string;
export type OrgRole = Database["public"]["Enums"]["org_role"];
export type VehicleStatus = Database["public"]["Enums"]["vehicle_status"];
export type ExpenseStatus = Database["public"]["Enums"]["expense_status"];
export type SaleStatus = Database["public"]["Enums"]["sale_status"];
export type TransactionKind = Database["public"]["Enums"]["transaction_kind"];

export interface Organization { id: UUID; name: string; slug: string; opportunity_rate?: string | number; created_at: string; updated_at?: string }
export interface Branch { id: UUID; organization_id: UUID; name: string; is_active: boolean; opportunity_rate?: string | number | null }
export interface Vehicle {
 id: UUID; organization_id: UUID; branch_id: UUID; internal_code: string; plate: string | null;
 brand: string; model: string; model_year: number | null; color: string | null;
 acquisition_date: string; acquisition_amount: string; status: VehicleStatus; notes: string | null;
 fipe_value?: string | number | null; target_margin?: string | number | null; is_repasse?: boolean;
 created_at: string; updated_at: string; deleted_at?: string | null;
}
export interface Expense {
 id: UUID; organization_id: UUID; branch_id: UUID; vehicle_id: UUID | null; category_id: UUID | null;
 description: string; amount: string; amount_paid: string; expense_date: string; due_date: string | null;
 status: ExpenseStatus; is_vehicle_direct: boolean; planned_at: string | null; incurred_at: string | null;
 paid_at: string | null; reversed_at: string | null; reversal_reason: string | null; created_at: string;
}
export interface Sale {
 id: UUID; organization_id: UUID; branch_id: UUID; vehicle_id: UUID; status: SaleStatus; sale_date: string;
 delivery_date?: string | null; gross_amount: string; variable_costs: string; customer_name: string | null;
 cancelled_at: string | null; cancellation_reason: string | null; created_at: string;
}
export interface SaleReceipt {
 id: UUID; sale_id: UUID; amount: string; received_at: string;
 classification: "sale_payment" | "excess" | "refund"; notes: string | null;
 organization_id?: UUID; branch_id?: UUID;
}
export interface FinancialTransaction {
 id: UUID; organization_id: UUID; branch_id: UUID; kind: TransactionKind | string; direction: "in" | "out";
 amount: string; occurred_at: string; vehicle_id: UUID | null; expense_id: UUID | null;
 sale_id: UUID | null; receipt_id: UUID | null; warranty_claim_id?: UUID | null; commission_id?: UUID | null;
 description: string; idempotency_key: string | null;
}
export interface DocumentRecord {
 id: UUID; organization_id: UUID; branch_id: UUID | null; entity_type: "vehicle" | "expense" | "sale" | "organization";
 entity_id: UUID; bucket_id: string; object_path: string; file_name: string; mime_type: string; size_bytes: number; created_at: string;
}
export interface VehicleBranchTransfer {
 id: UUID; organization_id: UUID; vehicle_id: UUID; from_branch_id: UUID; to_branch_id: UUID;
 transfer_open_expenses: boolean; notes: string | null; transferred_by: UUID | null; created_at: string;
}
export interface WarrantyClaim {
 id: UUID; organization_id: UUID; branch_id: UUID; vehicle_id: UUID; sale_id: UUID | null;
 claim_number: string; opened_at: string; reported_at: string; legal_window_end: string | null;
 status: "open" | "in_analysis" | "authorized" | "in_repair" | "resolved" | "denied" | "cancelled";
 issue_description: string; diagnosis: string | null; resolution: string | null; supplier_name: string | null;
 parts_cost: string; labor_cost: string; other_cost: string; total_cost: string; resolved_at: string | null;
 created_at: string; updated_at: string;
}
export interface VehicleChecklist {
 id: UUID; organization_id: UUID; branch_id: UUID; vehicle_id: UUID; inspection_id: UUID;
 item_key: string; item_label: string; status: "pending" | "approved" | "attention" | "not_applicable";
 notes: string | null; evidence_document_id: UUID | null; checked_by: UUID | null; checked_at: string | null; created_at: string;
}
export interface CommissionRule {
 id: UUID; organization_id: UUID; branch_id: UUID | null; beneficiary_role: "sales" | "capturer";
 calculation_basis: "sale_amount" | "contribution_result"; calculation_type: "percentage" | "fixed";
 rate: string; is_active: boolean; effective_from: string; effective_until: string | null;
}
export interface Commission {
 id: UUID; organization_id: UUID; branch_id: UUID; sale_id: UUID; vehicle_id: UUID; rule_id: UUID | null;
 beneficiary_user_id: UUID; beneficiary_role: "sales" | "capturer"; calculation_basis: "sale_amount" | "contribution_result";
 base_amount: string; rate: string; amount: string; status: "pending" | "approved" | "paid" | "cancelled";
 earned_at: string; approved_at: string | null; paid_at: string | null;
}
export interface FinancialSnapshot {
 acquisitionCost: string; incurredExpenses: string; plannedExpenses: string; capitalDisbursed: string;
 outstandingObligations: string; incurredCost: string; projectedCost: string; grossProfit: string | null;
 contributionResult: string | null; receivedAmount: string; accountsReceivable: string;
 marginPercent: string | null; roiPercent: string | null; dailyOpportunityCost: string;
 accumulatedOpportunityCost: string; daysInStock: number; agingBand: "current" | "30d" | "45d" | "60d";
 extraRevenue: string; warrantyCost: string; commissionCost: string; adjustedNetProfit: string | null;
 warrantyWindowEnd: string | null; warrantyActive: boolean;
}
