import { dataMode, requireSupabase } from "../../lib/supabase";
import { demoStore } from "../demo/demoStore";
import type { Commission, CommissionRule, FinancialTransaction, VehicleChecklist, WarrantyClaim } from "../../types/database";

export async function listWarrantyClaims(vehicleId: string): Promise<WarrantyClaim[]> {
 if (dataMode === "demo") return demoStore.warrantyClaims.filter(x => x.vehicle_id === vehicleId);
 const { data, error } = await requireSupabase().from("warranty_claims").select("*").eq("vehicle_id", vehicleId).order("reported_at", { ascending: false });
 if (error) throw error; return (data ?? []) as WarrantyClaim[];
}
export async function createWarrantyClaim(input: Omit<WarrantyClaim, "id" | "total_cost" | "created_at" | "updated_at">): Promise<WarrantyClaim> {
 if (dataMode === "demo") {
  const row = { ...input, id: crypto.randomUUID(), total_cost: (Number(input.parts_cost) + Number(input.labor_cost) + Number(input.other_cost)).toFixed(2), created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
  demoStore.warrantyClaims.unshift(row); return row;
 }
 const { data, error } = await requireSupabase().from("warranty_claims").insert(input).select("*").single();
 if (error) throw error; return data as WarrantyClaim;
}
export async function listVehicleChecklist(vehicleId: string, inspectionId?: string): Promise<VehicleChecklist[]> {
 if (dataMode === "demo") return demoStore.checklists.filter(x => x.vehicle_id === vehicleId && (!inspectionId || x.inspection_id === inspectionId));
 let query = requireSupabase().from("vehicle_checklists").select("*").eq("vehicle_id", vehicleId).order("item_key");
 if (inspectionId) query = query.eq("inspection_id", inspectionId);
 const { data, error } = await query; if (error) throw error; return (data ?? []) as VehicleChecklist[];
}
export async function saveVehicleChecklistItem(input: Pick<VehicleChecklist, "organization_id" | "branch_id" | "vehicle_id" | "inspection_id" | "item_key" | "item_label" | "status" | "notes" | "evidence_document_id">): Promise<VehicleChecklist> {
 if (dataMode === "demo") {
  const current = demoStore.checklists.find(x => x.inspection_id === input.inspection_id && x.item_key === input.item_key);
  if (current) { Object.assign(current, input, { checked_at: new Date().toISOString() }); return current; }
  const row: VehicleChecklist = { ...input, id: crypto.randomUUID(), checked_by: null, checked_at: new Date().toISOString(), created_at: new Date().toISOString() };
  demoStore.checklists.push(row); return row;
 }
 const { data: userData } = await requireSupabase().auth.getUser();
 const { data, error } = await requireSupabase().from("vehicle_checklists").upsert({ ...input, checked_by: userData.user?.id ?? null, checked_at: new Date().toISOString() }, { onConflict: "inspection_id,item_key" }).select("*").single();
 if (error) throw error; return data as VehicleChecklist;
}
export async function listCommissions(saleId?: string): Promise<Commission[]> {
 if (dataMode === "demo") return demoStore.commissions.filter(x => !saleId || x.sale_id === saleId);
 let query = requireSupabase().from("commissions").select("*").order("earned_at", { ascending: false });
 if (saleId) query = query.eq("sale_id", saleId);
 const { data, error } = await query; if (error) throw error; return (data ?? []) as Commission[];
}
export async function listCommissionRules(organizationId: string): Promise<CommissionRule[]> {
 if (dataMode === "demo") return demoStore.commissionRules.filter(x => x.organization_id === organizationId);
 const { data, error } = await requireSupabase().from("commission_rules").select("*").eq("organization_id", organizationId).order("effective_from", { ascending: false });
 if (error) throw error; return (data ?? []) as CommissionRule[];
}
export async function recordExtraSaleRevenue(input: { organization_id: string; branch_id: string; vehicle_id: string; sale_id: string; kind: "retorno_bancario" | "consorcio"; amount: string; occurred_at?: string; description: string; idempotency_key?: string }): Promise<FinancialTransaction> {
 if (Number(input.amount) <= 0 || !Number.isFinite(Number(input.amount))) throw new Error("Informe um valor positivo.");
 const row: FinancialTransaction = { id: crypto.randomUUID(), organization_id: input.organization_id, branch_id: input.branch_id, vehicle_id: input.vehicle_id, sale_id: input.sale_id, kind: input.kind, direction: "in", amount: input.amount, occurred_at: input.occurred_at ?? new Date().toISOString(), expense_id: null, receipt_id: null, description: input.description, idempotency_key: input.idempotency_key ?? null };
 if (dataMode === "demo") { demoStore.transactions.unshift(row); return row; }
 const { data, error } = await requireSupabase().from("financial_transactions").insert(row).select("*").single();
 if (error) throw error; return data as FinancialTransaction;
}
export async function updateVehicleCommercialData(vehicleId: string, input: { fipe_value: string | null; target_margin: string | null; is_repasse: boolean }): Promise<void> {
 if (dataMode === "demo") {
  const vehicle = demoStore.vehicles.find(x => x.id === vehicleId); if (!vehicle) throw new Error("Veículo não encontrado.");
  vehicle.fipe_value = input.fipe_value; vehicle.target_margin = input.target_margin; vehicle.is_repasse = input.is_repasse; return;
 }
 const { error } = await requireSupabase().from("vehicles").update(input).eq("id", vehicleId); if (error) throw error;
}
