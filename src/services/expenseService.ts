import {requireSupabase,dataMode} from '../lib/supabase';
import {demoStore} from './demo/demoStore';
import type {Expense,FinancialTransaction} from '../types/database';
import Decimal from 'decimal.js';

export async function listExpenses(orgId:string,vehicleId?:string,branchId?:string):Promise<Expense[]> {
 if(dataMode==='demo') return demoStore.expenses.filter(e=>e.organization_id===orgId&&(!vehicleId||e.vehicle_id===vehicleId));
 let q=requireSupabase().from('expenses').select('*').eq('organization_id',orgId).order('expense_date',{ascending:false});
 if(vehicleId) q=q.eq('vehicle_id',vehicleId);if(branchId)q=q.eq('branch_id',branchId);
 const {data,error}=await q; if(error) throw error; return (data??[]) as Expense[];
}
export async function createExpense(input:Omit<Expense,'id'|'created_at'>):Promise<Expense> {
 if(dataMode==='demo'){const e:Expense={...input,id:crypto.randomUUID(),created_at:new Date().toISOString()};demoStore.expenses.unshift(e);return e;}
 const {data,error}=await requireSupabase().from('expenses').insert(input).select('*').single();if(error)throw error;return data as Expense;
}
export async function markExpenseIncurred(id:string):Promise<void> {
 if(dataMode==='demo'){const e=demoStore.expenses.find(x=>x.id===id);if(!e||e.status!=='planned')throw new Error('Despesa planejada não encontrada.');e.status='incurred';e.incurred_at=new Date().toISOString();return;}
 const {error}=await requireSupabase().rpc('mark_expense_incurred',{p_expense_id:id});if(error)throw error;
}
/** Registers one cash outflow. The database locks the expense and rejects overpayment atomically. */
export async function recordExpensePayment(id:string,amount:string,key:string):Promise<string> {
 const payment=new Decimal(amount);
 if(!payment.isFinite()||!payment.gt(0)) throw new Error('Informe um valor de pagamento maior que zero.');
 if(dataMode==='demo'){
  const e=demoStore.expenses.find(x=>x.id===id);
  if(!e||e.status==='planned'||e.status==='reversed')throw new Error('Despesa não pode ser paga neste estado.');
  const paid=new Decimal(e.amount_paid??'0').plus(payment);
  if(paid.gt(e.amount))throw new Error('Pagamento excede o saldo pendente da despesa.');
  e.amount_paid=paid.toFixed(2);
  e.status=paid.eq(e.amount)?'paid':'partially_paid';
  e.paid_at=paid.eq(e.amount)?new Date().toISOString():null;
  const tx:FinancialTransaction={id:crypto.randomUUID(),organization_id:e.organization_id,branch_id:e.branch_id,kind:'expense_payment',direction:'out',amount:payment.toFixed(2),occurred_at:new Date().toISOString(),vehicle_id:e.vehicle_id,expense_id:e.id,sale_id:null,receipt_id:null,description:'Pagamento: '+e.description,idempotency_key:key};demoStore.transactions.unshift(tx);
  return 'demo-payment-'+key;
 }
 const {data,error}=await requireSupabase().rpc('record_expense_payment',{p_expense_id:id,p_amount:payment.toFixed(2),p_idempotency_key:key});
 if(error)throw error;return data as string;
}

export async function reverseExpense(id:string,reason:string):Promise<void>{
 const clean=reason.trim();if(!clean)throw new Error('Informe o motivo do estorno.');
 if(dataMode==='demo'){const e=demoStore.expenses.find(x=>x.id===id);if(!e)throw new Error('Despesa não encontrada.');if(e.status==='reversed')throw new Error('Despesa já estornada.');if(Number(e.amount_paid??0)>0){demoStore.transactions.unshift({id:crypto.randomUUID(),organization_id:e.organization_id,branch_id:e.branch_id,kind:'reversal',direction:'in',amount:e.amount_paid,occurred_at:new Date().toISOString(),vehicle_id:e.vehicle_id,expense_id:e.id,sale_id:null,receipt_id:null,description:'Estorno: '+e.description,idempotency_key:'expense-reversal-'+e.id});}e.status='reversed';e.reversed_at=new Date().toISOString();e.reversal_reason=clean;return;}
 const{error}=await requireSupabase().rpc('reverse_expense',{p_expense_id:id,p_reason:clean});if(error)throw error;
}
