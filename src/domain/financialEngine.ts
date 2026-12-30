import Decimal from 'decimal.js';
import type {Expense,FinancialSnapshot,Sale,SaleReceipt,Vehicle} from '../types/database';
Decimal.set({precision:24,rounding:Decimal.ROUND_HALF_UP});
const dec=(v:Decimal.Value|null|undefined)=>new Decimal(v??0);
const fmt=(v:Decimal)=>v.toDecimalPlaces(2,Decimal.ROUND_HALF_UP).toFixed(2);
const pct=(n:Decimal,d:Decimal)=>d.isZero()?null:fmt(n.div(d).mul(100));
export interface VehicleFinancialInput{vehicle:Pick<Vehicle,'acquisition_amount'>;expenses:Pick<Expense,'amount'|'status'>[];sale?:Pick<Sale,'gross_amount'|'variable_costs'|'status'>|null;receipts?:Pick<SaleReceipt,'amount'|'classification'>[]}
/** Planned costs are projected only. Incurred and unpaid costs already compose vehicle cost. */
export function calculateVehicleFinancials(input:VehicleFinancialInput):FinancialSnapshot{
 const acquisition=dec(input.vehicle.acquisition_amount);
 const incurred=input.expenses.filter(e=>e.status==='incurred'||e.status==='paid');
 const paid=input.expenses.filter(e=>e.status==='paid');
 const planned=input.expenses.filter(e=>e.status==='planned');
 const incurredExpenses=incurred.reduce((s,e)=>s.plus(dec(e.amount)),new Decimal(0));
 const paidExpenses=paid.reduce((s,e)=>s.plus(dec(e.amount)),new Decimal(0));
 const plannedExpenses=planned.reduce((s,e)=>s.plus(dec(e.amount)),new Decimal(0));
 const outstanding=input.expenses.filter(e=>e.status==='incurred').reduce((s,e)=>s.plus(dec(e.amount)),new Decimal(0));
 const incurredCost=acquisition.plus(incurredExpenses),projectedCost=incurredCost.plus(plannedExpenses);
 const capitalDisbursed=acquisition.plus(paidExpenses);
 const sale=input.sale?.status==='confirmed'?input.sale:null;
 const revenue=sale?dec(sale.gross_amount):null;
 const grossProfit=revenue?revenue.minus(incurredCost):null;
 const contribution=grossProfit&&sale?grossProfit.minus(dec(sale.variable_costs)):null;
 const receipts=input.receipts??[];
 const grossReceived=receipts.filter(r=>r.classification!=='refund').reduce((s,r)=>s.plus(dec(r.amount)),new Decimal(0));
 const refunds=receipts.filter(r=>r.classification==='refund').reduce((s,r)=>s.plus(dec(r.amount)),new Decimal(0));
 const netReceived=Decimal.max(0,grossReceived.minus(refunds));
 return{acquisitionCost:fmt(acquisition),incurredExpenses:fmt(incurredExpenses),plannedExpenses:fmt(plannedExpenses),capitalDisbursed:fmt(capitalDisbursed),outstandingObligations:fmt(outstanding),incurredCost:fmt(incurredCost),projectedCost:fmt(projectedCost),grossProfit:grossProfit?fmt(grossProfit):null,contributionResult:contribution?fmt(contribution):null,receivedAmount:fmt(netReceived),accountsReceivable:revenue?fmt(Decimal.max(0,revenue.minus(netReceived))):'0.00',marginPercent:contribution&&revenue?pct(contribution,revenue):null,roiPercent:contribution?pct(contribution,incurredCost):null};
}
export function sumMoney(values:Array<string|number>):string{return fmt(values.reduce((s,v)=>s.plus(dec(v)),new Decimal(0)));}
