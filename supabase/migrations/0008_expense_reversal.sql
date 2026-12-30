-- Expense corrections are handled by reversal plus a fresh expense record.
create or replace function public.reverse_expense(p_expense_id uuid,p_reason text)
returns uuid language plpgsql security definer set search_path=public as $$
declare e public.expenses; v_tx uuid;
begin
 if coalesce(trim(p_reason),'')='' then raise exception 'Informe o motivo do estorno'; end if;
 select * into e from public.expenses where id=p_expense_id for update;
 if not found then raise exception 'Despesa não encontrada'; end if;
 if not public.can_access_branch(e.organization_id,e.branch_id,true) then raise exception 'Sem permissão'; end if;
 if e.status='reversed' then raise exception 'Esta despesa já foi estornada'; end if;
 if coalesce(e.amount_paid,0)>0 then
  insert into public.financial_transactions(organization_id,branch_id,kind,direction,amount,occurred_at,vehicle_id,expense_id,idempotency_key,description,created_by)
  values(e.organization_id,e.branch_id,'reversal','in',e.amount_paid,now(),e.vehicle_id,e.id,'expense-reversal:'||e.id::text,'Estorno: '||e.description,auth.uid())
  on conflict(organization_id,idempotency_key) do nothing
  returning id into v_tx;
 end if;
 update public.expenses set status='reversed',reversed_at=now(),reversal_reason=trim(p_reason) where id=e.id;
 return v_tx;
end $$;
revoke all on function public.reverse_expense(uuid,text) from public;
grant execute on function public.reverse_expense(uuid,text) to authenticated;
