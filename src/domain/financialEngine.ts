import Decimal from "decimal.js";
import type { Commission, Expense, FinancialSnapshot, FinancialTransaction, Sale, SaleReceipt, Vehicle, WarrantyClaim } from "../types/database";

Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP });
const ZERO = new Decimal(0);
const dec = (value: Decimal.Value | null | undefined) => new Decimal(value ?? 0);
const fmt = (value: Decimal) => value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
const pct = (numerator: Decimal, denominator: Decimal) => denominator.isZero() ? null : fmt(numerator.div(denominator).mul(100));

function utcDate(value: string): Date {
 const date = new Date(value.length === 10 ? value + "T00:00:00.000Z" : value);
 if (Number.isNaN(date.getTime())) throw new Error("Data inválida no cálculo financeiro.");
 return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}
export function differenceInCalendarDays(start: string, end: string): number {
 const days = Math.floor((utcDate(end).getTime() - utcDate(start).getTime()) / 86_400_000);
 return Math.max(0, days);
}
export function calculateLegalWarrantyEnd(deliveryDate: string | null | undefined): string | null {
 if (!deliveryDate) return null;
 const date = utcDate(deliveryDate);
 date.setUTCDate(date.getUTCDate() + 90);
 return date.toISOString().slice(0, 10);
}

export interface VehicleFinancialInput {
 vehicle: Pick<Vehicle, "acquisition_amount"> & Partial<Pick<Vehicle, "acquisition_date" | "fipe_value" | "target_margin">>;
 expenses: Pick<Expense, "amount" | "amount_paid" | "status">[];
 sale?: (Pick<Sale, "gross_amount" | "variable_costs" | "status"> & Partial<Pick<Sale, "sale_date" | "delivery_date">>) | null;
 receipts?: Pick<SaleReceipt, "amount" | "classification">[];
 monthlyOpportunityRate?: Decimal.Value | null;
 asOfDate?: string;
 warrantyClaims?: Pick<WarrantyClaim, "total_cost" | "status">[];
 commissions?: Pick<Commission, "amount" | "status">[];
 extraTransactions?: Pick<FinancialTransaction, "amount" | "kind" | "direction">[];
 capitalTransactions?: Pick<FinancialTransaction, "amount" | "kind" | "direction" | "occurred_at">[];
}

/** Separates economic recognition from cash settlement. Planned and reversed expenses never inflate incurred cost. */
export function calculateVehicleFinancials(input: VehicleFinancialInput): FinancialSnapshot {
 const acquisition = dec(input.vehicle.acquisition_amount);
 const incurred = input.expenses.filter(e => ["incurred", "partially_paid", "paid"].includes(e.status));
 const incurredExpenses = incurred.reduce((sum, e) => sum.plus(dec(e.amount)), ZERO);
 const plannedExpenses = input.expenses.filter(e => e.status === "planned").reduce((sum, e) => sum.plus(dec(e.amount)), ZERO);
 const paidExpenseCash = input.expenses.filter(e => e.status !== "reversed").reduce((sum, e) => sum.plus(dec(e.amount_paid ?? (e.status === "paid" ? e.amount : 0))), ZERO);
 const outstanding = incurred.reduce((sum, e) => sum.plus(Decimal.max(ZERO, dec(e.amount).minus(dec(e.amount_paid)))), ZERO);
 const incurredCost = acquisition.plus(incurredExpenses);
 const projectedCost = incurredCost.plus(plannedExpenses);
 const capitalDisbursed = acquisition.plus(paidExpenseCash);

 const activeSale = input.sale?.status === "confirmed" ? input.sale : null;
 const revenue = activeSale ? dec(activeSale.gross_amount) : null;
 const grossProfit = revenue ? revenue.minus(incurredCost) : null;
 const contribution = grossProfit && activeSale ? grossProfit.minus(dec(activeSale.variable_costs)) : null;

 // Only ordinary sale installments reduce receivables. Excess is a separate revenue classification.
 const receiptRows = input.receipts ?? [];
 const salePayments = receiptRows.filter(r => r.classification === "sale_payment").reduce((sum, r) => sum.plus(dec(r.amount)), ZERO);
 const refunds = receiptRows.filter(r => r.classification === "refund").reduce((sum, r) => sum.plus(dec(r.amount)), ZERO);
 const netReceived = Decimal.max(ZERO, salePayments.minus(refunds));
 const accountsReceivable = revenue ? Decimal.max(ZERO, revenue.minus(netReceived)) : ZERO;

 const asOf = input.asOfDate ?? new Date().toISOString().slice(0, 10);
 const stockStart = input.vehicle.acquisition_date;
 const stockEnd = activeSale?.sale_date ?? asOf;
 const daysInStock = stockStart ? differenceInCalendarDays(stockStart, stockEnd) : 0;
 const monthlyRate = dec(input.monthlyOpportunityRate);
 if (monthlyRate.lt(0) || monthlyRate.gt(100)) throw new Error("A taxa mensal de oportunidade deve estar entre 0% e 100%.");
 const dailyOpportunity = capitalDisbursed.mul(monthlyRate).div(100).div(30);
 const accumulatedOpportunity = input.capitalTransactions?.length
  ? Decimal.max(ZERO, input.capitalTransactions.reduce((sum, tx) => {
    const days = differenceInCalendarDays(tx.occurred_at.slice(0, 10), stockEnd);
    const cost = dec(tx.amount).mul(monthlyRate).div(100).div(30).mul(days);
    if (tx.direction === "out" && (tx.kind === "acquisition" || tx.kind === "expense_payment")) return sum.plus(cost);
    if (tx.direction === "in" && tx.kind === "reversal") return sum.minus(cost);
    return sum;
   }, ZERO))
  : dailyOpportunity.mul(daysInStock);

 const warrantyCost = (input.warrantyClaims ?? []).reduce((sum, claim) => sum.plus(dec(claim.total_cost)), ZERO);
 // Commission snapshots are counted once as earned cost. commission_payment ledger rows are cash settlement only.
 const commissionCost = (input.commissions ?? []).filter(c => c.status !== "cancelled").reduce((sum, commission) => sum.plus(dec(commission.amount)), ZERO);
 const extraRevenue = (input.extraTransactions ?? [])
  .filter(t => t.direction === "in" && (t.kind === "retorno_bancario" || t.kind === "consorcio"))
  .reduce((sum, transaction) => sum.plus(dec(transaction.amount)), ZERO);
 const adjusted = contribution ? contribution.plus(extraRevenue).minus(accumulatedOpportunity).minus(warrantyCost).minus(commissionCost) : null;

 const deliveryDate = activeSale?.delivery_date ?? null;
 const warrantyWindowEnd = calculateLegalWarrantyEnd(deliveryDate);
 const warrantyActive = Boolean(warrantyWindowEnd && asOf >= (deliveryDate as string) && asOf <= warrantyWindowEnd);
 const agingBand: FinancialSnapshot["agingBand"] = daysInStock > 60 ? "60d" : daysInStock > 45 ? "45d" : daysInStock > 30 ? "30d" : "current";

 return {
  acquisitionCost: fmt(acquisition), incurredExpenses: fmt(incurredExpenses), plannedExpenses: fmt(plannedExpenses),
  capitalDisbursed: fmt(capitalDisbursed), outstandingObligations: fmt(outstanding), incurredCost: fmt(incurredCost),
  projectedCost: fmt(projectedCost), grossProfit: grossProfit ? fmt(grossProfit) : null,
  contributionResult: contribution ? fmt(contribution) : null, receivedAmount: fmt(netReceived),
  accountsReceivable: fmt(accountsReceivable), marginPercent: contribution && revenue ? pct(contribution, revenue) : null,
  roiPercent: contribution ? pct(contribution, incurredCost) : null, dailyOpportunityCost: fmt(dailyOpportunity),
  accumulatedOpportunityCost: fmt(accumulatedOpportunity), daysInStock, agingBand, extraRevenue: fmt(extraRevenue),
  warrantyCost: fmt(warrantyCost), commissionCost: fmt(commissionCost), adjustedNetProfit: adjusted ? fmt(adjusted) : null,
  warrantyWindowEnd, warrantyActive
 };
}

/** Maximum purchase price = FIPE less target margin in currency and forecast preparation costs. */
export function calculatePurchaseCeiling(input: { fipeValue: Decimal.Value; targetMarginPercent: Decimal.Value; forecastPreparationCosts: Decimal.Value }): string {
 const fipe = dec(input.fipeValue), margin = dec(input.targetMarginPercent), costs = dec(input.forecastPreparationCosts);
 if (fipe.lt(0) || costs.lt(0) || margin.lt(0) || margin.gt(100)) throw new Error("Valores inválidos para o teto de compra.");
 return fmt(Decimal.max(ZERO, fipe.mul(new Decimal(1).minus(margin.div(100))).minus(costs)));
}
export function sumMoney(values: Array<string | number>): string {
 return fmt(values.reduce((sum, value) => sum.plus(dec(value)), ZERO));
}
