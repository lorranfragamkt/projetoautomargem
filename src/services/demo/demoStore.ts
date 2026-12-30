import type { Commission, CommissionRule, DocumentRecord, Expense, FinancialTransaction, Sale, SaleReceipt, Vehicle, VehicleBranchTransfer, VehicleChecklist, WarrantyClaim } from "../../types/database";
const now = new Date().toISOString();
const seedVehicle: Vehicle = { id: "demo-vehicle-001", organization_id: "demo-org", branch_id: "demo-branch", internal_code: "AM-0001", plate: "RJK1A23", brand: "Volkswagen", model: "Polo 1.0 MPI", model_year: 2022, color: "Prata", acquisition_date: now.slice(0,10), acquisition_amount: "62500.00", fipe_value: "72000.00", target_margin: "12", is_repasse: false, status: "available", notes: null, created_at: now, updated_at: now };
const seedExpenses: Expense[] = [
 { id: "demo-exp-1", organization_id: "demo-org", branch_id: "demo-branch", vehicle_id: seedVehicle.id, category_id: null, description: "Revisão e preparação", amount: "1250.00", amount_paid: "1250.00", expense_date: now.slice(0,10), due_date: null, status: "paid", is_vehicle_direct: true, planned_at: null, incurred_at: now, paid_at: now, reversed_at: null, reversal_reason: null, created_at: now },
 { id: "demo-exp-2", organization_id: "demo-org", branch_id: "demo-branch", vehicle_id: seedVehicle.id, category_id: null, description: "Polimento", amount: "350.00", amount_paid: "0.00", expense_date: now.slice(0,10), due_date: null, status: "planned", is_vehicle_direct: true, planned_at: now, incurred_at: null, paid_at: null, reversed_at: null, reversal_reason: null, created_at: now }
];
const seedTransactions: FinancialTransaction[] = [
 { id: "demo-tx-acq", organization_id: "demo-org", branch_id: "demo-branch", kind: "acquisition", direction: "out", amount: "62500.00", occurred_at: now, vehicle_id: seedVehicle.id, expense_id: null, sale_id: null, receipt_id: null, description: "Aquisição do veículo AM-0001", idempotency_key: "demo-acq-1" },
 { id: "demo-tx-exp", organization_id: "demo-org", branch_id: "demo-branch", kind: "expense_payment", direction: "out", amount: "1250.00", occurred_at: now, vehicle_id: seedVehicle.id, expense_id: "demo-exp-1", sale_id: null, receipt_id: null, description: "Pagamento: Revisão e preparação", idempotency_key: "demo-exp-1" }
];
export const demoStore = {
 vehicles: [seedVehicle] as Vehicle[], expenses: [...seedExpenses] as Expense[], sales: [] as Sale[], receipts: [] as SaleReceipt[],
 documents: [] as DocumentRecord[], transfers: [] as VehicleBranchTransfer[], transactions: [...seedTransactions] as FinancialTransaction[],
 warrantyClaims: [] as WarrantyClaim[], checklists: [] as VehicleChecklist[], commissions: [] as Commission[], commissionRules: [] as CommissionRule[],
 reset() {
  this.vehicles.splice(0, this.vehicles.length, seedVehicle); this.expenses.splice(0, this.expenses.length, ...seedExpenses);
  this.sales.splice(0); this.receipts.splice(0); this.documents.splice(0); this.transfers.splice(0); this.transactions.splice(0, this.transactions.length, ...seedTransactions);
  this.warrantyClaims.splice(0); this.checklists.splice(0); this.commissions.splice(0); this.commissionRules.splice(0);
 }
};
