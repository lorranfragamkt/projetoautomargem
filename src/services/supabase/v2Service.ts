import Decimal from "decimal.js";
import { dataMode, requireSupabase } from "../../lib/supabase";
import { demoStore } from "../demo/demoStore";
import type { Commission, CommissionRule, FinancialTransaction, VehicleChecklist, WarrantyClaim } from "../../types/database";
export async function listWarrantyClaims(vehicleId: string): Promise<WarrantyClaim[]> {
 if (dataMode === "demo") return demoStore.warrantyClaims.filter(x => x.vehicle_id === vehicleId);
 const { data, error } = await requireSupabase().from("warranty_claims").select("*").eq("vehicle_id", vehicleId).order("reported_at", { ascending: false });
 if (error) throw error; return (data ?? []) as WarrantyClaim[];
}
export async function createWarrantyClaim(input: Omit<WarrantyClaim, "id" | "total_cost" | "created_at" | "updated_at">): Promise<WarrantyClaim> {
 if (dataMode === "demo") { const row: WarrantyClaim = { ...input, id: crypto.randomUUID(), total_cost: new Decimal(input.parts_cost).plus(input.labor_cost).plus(input.other_cost).toFixed(2), created_at: new Date().toISOString(), updated_at: new Date().toISOString() }; demoStore.warrantyClaims.unshift(row); return row; }
 const { data, error } = await requireSupabase().from("warranty_claims").insert(input).select("*").single();
 if (error) throw error; return data as WarrantyClaim;
}
export async function updateWarrantyClaim(id: string, input: Pick<WarrantyClaim, "status" | "diagnosis" | "resolution" | "supplier_name" | "parts_cost" | "labor_cost" | "other_cost">): Promise<void> {
 if (dataMode === "demo") {
  const claim = demoStore.warrantyClaims.find(x => x.id === id); if (!claim) throw new Error("Ocorrência não encontrada.");
  Object.assign(claim, input, { updated_at: new Date().toISOString(), resolved_at: input.status === "resolved" ? new Date().toISOString() : null });
  claim.total_cost = new Decimal(claim.parts_cost).plus(claim.labor_cost).plus(claim.other_cost).toFixed(2); return;
 }
 const { error } = await requireSupabase().from("warranty_claims").update(input).eq("id", id);
 if (error) throw error;
}
export async function listVehicleChecklist(vehicleId: string): Promise<VehicleChecklist[]> {
 if (dataMode === "demo") return demoStore.checklists.filter(x => x.vehicle_id === vehicleId).sort((a,b)=>b.created_at.localeCompare(a.created_at));
 const { data, error } = await requireSupabase().from("vehicle_checklists").select("*").eq("vehicle_id", vehicleId).order("created_at", { ascending: false });
 if (error) throw error; return (data ?? []) as VehicleChecklist[];
}
export async function saveVehicleChecklistItem(input: Pick<VehicleChecklist, "organization_id" | "branch_id" | "vehicle_id" | "inspection_id" | "item_key" | "item_label" | "status" | "notes" | "evidence_document_id">): Promise<VehicleChecklist> {
 if (dataMode === "demo") {
  const current = demoStore.checklists.find(x => x.inspection_id === input.inspection_id && x.item_key === input.item_key);
  if (current) { Object.assign(current, input, { checked_at: new Date().toISOString() }); return current; }
  const row: VehicleChecklist = { ...input, id: crypto.randomUUID(), checked_by: null, checked_at: new Date().toISOString(), created_at: new Date().toISOString() }; demoStore.checklists.push(row); return row;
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
export async function createCommissionRule(input: Omit<CommissionRule, "id">): Promise<CommissionRule> {
 if (dataMode === "demo") { const row = { ...input, id: crypto.randomUUID() }; demoStore.commissionRules.unshift(row); return row; }
 const { data, error } = await requireSupabase().from("commission_rules").insert(input).select("*").single();
 if (error) throw error; return data as CommissionRule;
}
export async function createCommissionSnapshot(input: { saleId: string; beneficiaryUserId: string; beneficiaryRole: "sales" | "capturer"; ruleId: string }): Promise<string> {
 if (dataMode === "demo") {
  const sale = demoStore.sales.find(x => x.id === input.saleId && x.status === "confirmed");
  const rule = demoStore.commissionRules.find(x => x.id === input.ruleId && x.beneficiary_role === input.beneficiaryRole && x.is_active);
  if (!sale || !rule) throw new Error("Venda ou regra de comissão inválida.");
  const vehicle = demoStore.vehicles.find(x => x.id === sale.vehicle_id);
  const incurredExpenses = demoStore.expenses.filter(x => x.vehicle_id === sale.vehicle_id && ["incurred","partially_paid","paid"].includes(x.status)).reduce((sum,x)=>sum.plus(x.amount),new Decimal(0));
  const base = rule.calculation_basis === "sale_amount" ? new Decimal(sale.gross_amount) : Decimal.max(0,new Decimal(sale.gross_amount).minus(sale.variable_costs).minus(vehicle?.acquisition_amount ?? 0).minus(incurredExpenses));
  const amount = rule.calculation_type === "percentage" ? base.mul(rule.rate).div(100) : new Decimal(rule.rate);
  const row: Commission = { id: crypto.randomUUID(), organization_id: sale.organization_id, branch_id: sale.branch_id, sale_id: sale.id, vehicle_id: sale.vehicle_id, rule_id: rule.id, beneficiary_user_id: input.beneficiaryUserId, beneficiary_role: input.beneficiaryRole, calculation_basis: rule.calculation_basis, base_amount: base.toFixed(2), rate: String(rule.rate), amount: amount.toFixed(2), status: "pending", earned_at: new Date().toISOString(), approved_at: null, paid_at: null };
  demoStore.commissions.push(row); return row.id;
 }
 const { data, error } = await requireSupabase().rpc("create_commission_snapshot", { p_sale_id: input.saleId, p_beneficiary_user_id: input.beneficiaryUserId, p_beneficiary_role: input.beneficiaryRole, p_rule_id: input.ruleId });
 if (error) throw error; return data as string;
}
export async function payCommission(commissionId: string): Promise<string> {
 if (dataMode === "demo") {
  const commission = demoStore.commissions.find(x => x.id === commissionId);
  if (!commission || commission.status === "cancelled") throw new Error("Comissão não pode ser paga.");
  if (commission.status === "paid") return "demo-commission-payment-" + commission.id;
  commission.status = "paid"; commission.paid_at = new Date().toISOString();
  const tx: FinancialTransaction = { id: crypto.randomUUID(), organization_id: commission.organization_id, branch_id: commission.branch_id, kind: "commission_payment", direction: "out", amount: commission.amount, occurred_at: commission.paid_at, vehicle_id: commission.vehicle_id, expense_id: null, sale_id: commission.sale_id, receipt_id: null, commission_id: commission.id, description: "Pagamento de comissão", idempotency_key: "commission-payment:" + commission.id };
  demoStore.transactions.unshift(tx); return tx.id;
 }
 const { data, error } = await requireSupabase().rpc("pay_commission", { p_commission_id: commissionId });
 if (error) throw error; return data as string;
}
export async function recordExtraSaleRevenue(input: { organization_id: string; branch_id: string; vehicle_id: string; sale_id: string; kind: "retorno_bancario" | "consorcio"; amount: string; occurred_at?: string; description: string; idempotency_key?: string }): Promise<FinancialTransaction> {
 if (!new Decimal(input.amount).isFinite() || new Decimal(input.amount).lte(0)) throw new Error("Informe um valor positivo.");
 const row: FinancialTransaction = { id: crypto.randomUUID(), organization_id: input.organization_id, branch_id: input.branch_id, vehicle_id: input.vehicle_id, sale_id: input.sale_id, kind: input.kind, direction: "in", amount: input.amount, occurred_at: input.occurred_at ?? new Date().toISOString(), expense_id: null, receipt_id: null, description: input.description, idempotency_key: input.idempotency_key ?? null };
 if (dataMode === "demo") { demoStore.transactions.unshift(row); return row; }
 const { data, error } = await requireSupabase().from("financial_transactions").insert(row).select("*").single();
 if (error) throw error; return data as FinancialTransaction;
}
export async function updateVehicleCommercialData(vehicleId: string, input: { fipe_value: string | null; target_margin: string | null; is_repasse: boolean }): Promise<void> {
 if (dataMode === "demo") { const vehicle = demoStore.vehicles.find(x => x.id === vehicleId); if (!vehicle) throw new Error("Veículo não encontrado."); vehicle.fipe_value = input.fipe_value; vehicle.target_margin = input.target_margin; vehicle.is_repasse = input.is_repasse; return; }
 const { error } = await requireSupabase().from("vehicles").update(input).eq("id", vehicleId); if (error) throw error;
}
