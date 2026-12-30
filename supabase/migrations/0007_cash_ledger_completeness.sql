-- Complete cash ledger for vehicle acquisitions and legacy paid expenses.
update public.expenses set amount_paid=amount where status='paid' and amount_paid=0;
insert into public.financial_transactions(organization_id,branch_id,kind,direction,amount,occurred_at,vehicle_id,description,idempotency_key)
select e.organization_id,e.branch_id,'expense_payment','out',e.amount,e.paid_at,e.vehicle_id,'Pagamento legado: '||e.description,'legacy-expense-payment:'||e.id::text
from public.expenses e
where e.status='paid' and e.amount>0
and not exists(select 1 from public.financial_transactions t where t.expense_id=e.id and t.kind='expense_payment');

create or replace function public.record_vehicle_acquisition_cash()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.acquisition_amount>0 then
  insert into public.financial_transactions(organization_id,branch_id,kind,direction,amount,occurred_at,vehicle_id,idempotency_key,description,created_by)
  values(new.organization_id,new.branch_id,'acquisition','out',new.acquisition_amount,new.acquisition_date::timestamptz,new.id,'vehicle-acquisition:'||new.id::text,'Aquisição do veículo '||new.internal_code,new.created_by)
  on conflict(organization_id,idempotency_key) do nothing;
 end if;
 return new;
end $$;
drop trigger if exists vehicles_acquisition_cash on public.vehicles;
create trigger vehicles_acquisition_cash after insert on public.vehicles for each row execute function public.record_vehicle_acquisition_cash();

insert into public.financial_transactions(organization_id,branch_id,kind,direction,amount,occurred_at,vehicle_id,idempotency_key,description,created_by)
select v.organization_id,v.branch_id,'acquisition','out',v.acquisition_amount,v.acquisition_date::timestamptz,v.id,'vehicle-acquisition:'||v.id::text,'Aquisição do veículo '||v.internal_code,v.created_by
from public.vehicles v
where v.acquisition_amount>0
and not exists(select 1 from public.financial_transactions t where t.organization_id=v.organization_id and t.idempotency_key='vehicle-acquisition:'||v.id::text);
