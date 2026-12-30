import { dataMode, requireSupabase } from "../../lib/supabase";
import { calculateVehicleFinancials } from "../../domain/financialEngine";
import { demoStore } from "../demo/demoStore";
import type { FinancialSnapshot } from "../../types/database";

export async function getVehicleFinancialSnapshot(vehicleId: string, asOfDate?: string): Promise<FinancialSnapshot> {
 if (dataMode === "demo") {
  const vehicle = demoStore.vehicles.find(x => x.id === vehicleId); if (!vehicle) throw new Error("Veículo não encontrado.");
  const sale = demoStore.sales.filter(x => x.vehicle_id === vehicleId && x.status === "confirmed").at(-1) ?? null;
  return calculateVehicleFinancials({ vehicle, expenses: demoStore.expenses.filter(x => x.vehicle_id === vehicleId), sale, receipts: sale ? demoStore.receipts.filter(x => x.sale_id === sale.id) : [], warrantyClaims: sale ? demoStore.warrantyClaims.filter(x => x.sale_id === sale.id) : [], commissions: sale ? demoStore.commissions.filter(x => x.sale_id === sale.id) : [], extraTransactions: sale ? demoStore.transactions.filter(x => x.vehicle_id === vehicleId && x.sale_id === sale.id) : [], capitalTransactions: demoStore.transactions.filter(x => x.vehicle_id === vehicleId), asOfDate });
 }
 const client = requireSupabase();
 const { data: vehicle, error: vehicleError } = await client.from("vehicles").select("*").eq("id", vehicleId).single();
 if (vehicleError) throw vehicleError;
 const [expensesResult, saleResult, branchResult, orgResult] = await Promise.all([
  client.from("expenses").select("*").eq("vehicle_id", vehicleId),
  client.from("sales").select("*").eq("vehicle_id", vehicleId).eq("status", "confirmed").order("sale_date", { ascending: false }).limit(1).maybeSingle(),
  client.from("branches").select("opportunity_rate").eq("id", vehicle.branch_id).single(),
  client.from("organizations").select("opportunity_rate").eq("id", vehicle.organization_id).single()
 ]);
 for (const result of [expensesResult, saleResult, branchResult, orgResult]) if (result.error) throw result.error;
 const sale = saleResult.data;
 const [receiptsResult, claimsResult, commissionsResult, transactionsResult] = await Promise.all([
  sale ? client.from("sale_receipts").select("*").eq("sale_id", sale.id) : Promise.resolve({ data: [], error: null }),
  sale ? client.from("warranty_claims").select("*").eq("sale_id", sale.id) : Promise.resolve({ data: [], error: null }),
  sale ? client.from("commissions").select("*").eq("sale_id", sale.id) : Promise.resolve({ data: [], error: null }),
  client.from("financial_transactions").select("amount,kind,direction,occurred_at,sale_id").eq("vehicle_id", vehicleId)
 ]);
 for (const result of [receiptsResult, claimsResult, commissionsResult, transactionsResult]) if (result.error) throw result.error;
 return calculateVehicleFinancials({
  vehicle, expenses: expensesResult.data ?? [], sale, receipts: receiptsResult.data ?? [],
  monthlyOpportunityRate: branchResult.data?.opportunity_rate ?? orgResult.data?.opportunity_rate ?? 0,
  warrantyClaims: claimsResult.data ?? [], commissions: commissionsResult.data ?? [],
  extraTransactions: (transactionsResult.data ?? []).filter(tx => sale && tx.sale_id === sale.id), capitalTransactions: transactionsResult.data ?? [], asOfDate
 });
}
