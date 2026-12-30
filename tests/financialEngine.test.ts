import { describe, expect, it } from "vitest";
import { calculateLegalWarrantyEnd, calculatePurchaseCeiling, calculateVehicleFinancials } from "../src/domain/financialEngine";

describe("calculateVehicleFinancials", () => {
 const vehicle = { acquisition_amount: "50000.00", acquisition_date: "2026-01-01" };
 it("separates planned expenses from incurred cost and projected cost", () => {
  const result = calculateVehicleFinancials({ vehicle, expenses: [{ amount: "1000.00", amount_paid: "0.00", status: "planned" }] });
  expect(result.incurredCost).toBe("50000.00"); expect(result.projectedCost).toBe("51000.00");
 });
 it("separates cash paid from the full incurred obligation", () => {
  const result = calculateVehicleFinancials({ vehicle, expenses: [{ amount: "1000.00", amount_paid: "400.00", status: "partially_paid" }] });
  expect(result.incurredCost).toBe("51000.00"); expect(result.capitalDisbursed).toBe("50400.00"); expect(result.outstandingObligations).toBe("600.00");
 });
 it("calculates contribution, margin and ROI on a confirmed sale", () => {
  const result = calculateVehicleFinancials({ vehicle, expenses: [{ amount: "1000.00", amount_paid: "1000.00", status: "paid" }], sale: { gross_amount: "60000.00", variable_costs: "500.00", status: "confirmed" } });
  expect(result.grossProfit).toBe("9000.00"); expect(result.contributionResult).toBe("8500.00"); expect(result.marginPercent).toBe("14.17");
 });
 it("excludes reversed expenses and computes opportunity cost only on disbursed capital", () => {
  const result = calculateVehicleFinancials({ vehicle, expenses: [
   { amount: "1000.00", amount_paid: "1000.00", status: "paid" },
   { amount: "900.00", amount_paid: "0.00", status: "reversed" }
  ], monthlyOpportunityRate: "1.5", asOfDate: "2026-01-31" });
  expect(result.capitalDisbursed).toBe("51000.00"); expect(result.dailyOpportunityCost).toBe("25.50");
  expect(result.accumulatedOpportunityCost).toBe("765.00"); expect(result.daysInStock).toBe(30);
 });
 it("accrues opportunity cost from the actual cash movement dates", () => {
  const result = calculateVehicleFinancials({
   vehicle, expenses: [{ amount: "1000", amount_paid: "1000", status: "paid" }],
   monthlyOpportunityRate: "1.5", asOfDate: "2026-01-31",
   capitalTransactions: [
    { amount: "50000", kind: "acquisition", direction: "out", occurred_at: "2026-01-01T12:00:00Z" },
    { amount: "1000", kind: "expense_payment", direction: "out", occurred_at: "2026-01-16T12:00:00Z" }
   ]
  });
  expect(result.dailyOpportunityCost).toBe("25.50");
  expect(result.accumulatedOpportunityCost).toBe("757.50");
 });
 it("counts bank return and consortium as extra revenue, warranty and commission snapshots once", () => {
  const result = calculateVehicleFinancials({
   vehicle, expenses: [], sale: { gross_amount: "60000", variable_costs: "500", status: "confirmed", sale_date: "2026-01-31", delivery_date: "2026-02-02" },
   extraTransactions: [
    { amount: "1200", kind: "retorno_bancario", direction: "in" },
    { amount: "800", kind: "consorcio", direction: "in" },
    { amount: "10000", kind: "sale_receipt", direction: "in" },
    { amount: "400", kind: "commission_payment", direction: "out" }
   ],
   warrantyClaims: [{ total_cost: "700", status: "resolved" }],
   commissions: [{ amount: "900", status: "pending" }, { amount: "300", status: "paid" }, { amount: "500", status: "cancelled" }]
  });
  expect(result.extraRevenue).toBe("2000.00"); expect(result.warrantyCost).toBe("700.00");
  expect(result.commissionCost).toBe("1200.00"); expect(result.adjustedNetProfit).toBe("9600.00");
 });
 it("uses delivery date, not sale date, for the 90-day warranty window", () => {
  const result = calculateVehicleFinancials({ vehicle, expenses: [], sale: { gross_amount: "60000", variable_costs: "0", status: "confirmed", sale_date: "2026-01-10", delivery_date: "2026-01-20" }, asOfDate: "2026-02-01" });
  expect(result.warrantyWindowEnd).toBe("2026-04-20"); expect(result.warrantyActive).toBe(true);
  expect(calculateLegalWarrantyEnd("2026-01-20")).toBe("2026-04-20");
 });
 it("calculates a purchase ceiling from FIPE, target margin and preparation costs", () => {
  expect(calculatePurchaseCeiling({ fipeValue: "80000", targetMarginPercent: "12.5", forecastPreparationCosts: "3500" })).toBe("66500.00");
 });
 it("does not reduce receivables with excess receipts", () => {
  const result = calculateVehicleFinancials({ vehicle, expenses: [], sale: { gross_amount: "60000", variable_costs: "0", status: "confirmed" }, receipts: [
   { amount: "50000", classification: "sale_payment" }, { amount: "20000", classification: "excess" }
  ] });
  expect(result.receivedAmount).toBe("50000.00"); expect(result.accountsReceivable).toBe("10000.00");
 });
});
