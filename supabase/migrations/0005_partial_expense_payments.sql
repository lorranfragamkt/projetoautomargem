-- Partial payments: retain the original obligation and track cash actually paid.
alter type public.expense_status add value if not exists 'partially_paid';
alter table public.expenses add column if not exists amount_paid numeric(14,2) not null default 0 check(amount_paid>=0 and amount_paid<=amount);
create or replace function public.record_expense_payment(p_expense_id uuid,p_amount numeric,p_idempotency_key text)
returns uuid language plpgsql security definer set search_path=public as $$
declare e public.expenses; v_tx uuid; v_paid numeric; v_new_paid numeric;
begin
 if p_amount is null or p_amount<=0 then raise exception 'Valor deve ser positivo'; end if;
 if coalesce(trim(p_idempotency_key),'')='' then raise exception 'Chave de idempotência obrigatória'; end if;
 select * into e from public.expenses where id=p_expense_id for update;
 if not found then raise exception 'Despesa não encontrada'; end if;
 if not public.can_access_branch(e.organization_id,e.branch_id,true) then raise exception 'Sem permissão'; end if;
 if e.status='planned' then raise exception 'Reconheça a despesa antes de pagar'; end if;
 if e.status='reversed' then raise exception 'Despesa estornada'; end if;
 if exists(select 1 from public.financial_transactions where organization_id=e.organization_id and idempotency_key=p_idempotency_key) then
   select id into v_tx from public.financial_transactions where organization_id=e.organization_id and idempotency_key=p_idempotency_key;
   return v_tx;
 end if;
 v_paid:=coalesce(e.amount_paid,0);
 v_new_paid:=v_paid+p_amount;
 if v_new_paid>e.amount then raise exception 'Pagamento excede o saldo da despesa (% disponível)',(e.amount-v_paid); end if;
 insert into public.financial_transactions(organization_id,branch_id,kind,direction,amount,expense_id,vehicle_id,idempotency_key,description,created_by)
 values(e.organization_id,e.branch_id,'expense_payment','out',p_amount,e.id,e.vehicle_id,p_idempotency_key,'Pagamento de despesa: '||e.description,auth.uid())
 returning id into v_tx;
 update public.expenses set amount_paid=v_new_paid,
   status=case when v_new_paid=e.amount then 'paid'::public.expense_status else 'partially_paid'::public.expense_status end,
   paid_at=case when v_new_paid=e.amount then now() else null end
 where id=e.id;
 return v_tx;
end $$;
revoke all on function public.record_expense_payment(uuid,numeric,text) from public;
grant execute on function public.record_expense_payment(uuid,numeric,text) to authenticated;
