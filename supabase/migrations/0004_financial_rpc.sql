-- Atomic RPC operations. Ledger rows are append-only.
create or replace function public.record_expense_payment(p_expense_id uuid,p_amount numeric,p_idempotency_key text)
returns uuid language plpgsql security definer set search_path=public as $$
declare e public.expenses; v_tx uuid;
begin
 if p_amount<=0 then raise exception 'Valor deve ser positivo'; end if;
 select * into e from public.expenses where id=p_expense_id for update;
 if not found then raise exception 'Despesa não encontrada'; end if;
 if not public.can_access_branch(e.organization_id,e.branch_id,true) then raise exception 'Sem permissão'; end if;
 if e.status='planned' then raise exception 'Reconheça a despesa antes de pagar'; end if;
 if e.status='reversed' then raise exception 'Despesa estornada'; end if;
 insert into public.financial_transactions(organization_id,branch_id,kind,direction,amount,expense_id,vehicle_id,idempotency_key,description,created_by)
 values(e.organization_id,e.branch_id,'expense_payment','out',p_amount,e.id,e.vehicle_id,p_idempotency_key,'Pagamento: '||e.description,auth.uid())
 on conflict(organization_id,idempotency_key) do update set idempotency_key=excluded.idempotency_key
 returning id into v_tx;
 update public.expenses set status='paid',paid_at=coalesce(paid_at,now()) where id=e.id and status<>'paid';
 return v_tx;
end $$;

create or replace function public.mark_expense_incurred(p_expense_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare e public.expenses;
begin
 select * into e from public.expenses where id=p_expense_id for update;
 if not found or not public.can_access_branch(e.organization_id,e.branch_id,true) then raise exception 'Despesa não encontrada ou sem permissão'; end if;
 if e.status<>'planned' then raise exception 'Somente despesas planejadas podem ser reconhecidas'; end if;
 update public.expenses set status='incurred',incurred_at=now() where id=e.id;
end $$;

create or replace function public.record_sale(p_vehicle_id uuid,p_sale_date date,p_gross_amount numeric,p_variable_costs numeric default 0,p_customer_name text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare v public.vehicles; s uuid;
begin
 if p_gross_amount<=0 or p_variable_costs<0 then raise exception 'Valores inválidos'; end if;
 select * into v from public.vehicles where id=p_vehicle_id and deleted_at is null for update;
 if not found or not public.can_access_branch(v.organization_id,v.branch_id,true) then raise exception 'Veículo não encontrado ou sem permissão'; end if;
 if v.status not in ('available','reserved') then raise exception 'Veículo não está disponível para venda'; end if;
 insert into public.sales(organization_id,branch_id,vehicle_id,sale_date,gross_amount,variable_costs,customer_name,created_by)
 values(v.organization_id,v.branch_id,v.id,p_sale_date,p_gross_amount,p_variable_costs,p_customer_name,auth.uid()) returning id into s;
 update public.vehicles set status='sold' where id=v.id;
 return s;
end $$;

create or replace function public.record_sale_receipt(p_sale_id uuid,p_amount numeric,p_classification text default 'sale_payment',p_notes text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare s public.sales; r uuid; v_received numeric;
begin
 if p_amount<=0 then raise exception 'Valor deve ser positivo'; end if;
 select * into s from public.sales where id=p_sale_id for update;
 if not found or s.status<>'confirmed' or not public.can_access_branch(s.organization_id,s.branch_id,true) then raise exception 'Venda inválida ou sem permissão'; end if;
 select coalesce(sum(amount),0) into v_received from public.sale_receipts where sale_id=s.id and classification<>'refund';
 if v_received+p_amount>s.gross_amount and p_classification<>'excess' then raise exception 'Recebimento excede a venda; classifique o excedente'; end if;
 if p_classification not in ('sale_payment','excess','refund') then raise exception 'Classificação inválida'; end if;
 insert into public.sale_receipts(organization_id,branch_id,sale_id,amount,classification,notes,created_by)
 values(s.organization_id,s.branch_id,s.id,p_amount,p_classification,p_notes,auth.uid()) returning id into r;
 insert into public.financial_transactions(organization_id,branch_id,kind,direction,amount,sale_id,receipt_id,description,created_by)
 values(s.organization_id,s.branch_id,'sale_receipt','in',p_amount,s.id,r,'Recebimento de venda',auth.uid());
 return r;
end $$;

create or replace function public.cancel_sale(p_sale_id uuid,p_reason text)
returns void language plpgsql security definer set search_path=public as $$
declare s public.sales;
begin
 select * into s from public.sales where id=p_sale_id for update;
 if not found or s.status<>'confirmed' or not public.can_access_branch(s.organization_id,s.branch_id,true) then raise exception 'Venda inválida ou sem permissão'; end if;
 update public.sales set status='cancelled',cancelled_at=now(),cancellation_reason=trim(p_reason) where id=s.id;
 update public.vehicles set status='available' where id=s.vehicle_id;
end $$;

revoke all on function public.record_expense_payment(uuid,numeric,text) from public;
revoke all on function public.mark_expense_incurred(uuid) from public;
revoke all on function public.record_sale(uuid,date,numeric,numeric,text) from public;
revoke all on function public.record_sale_receipt(uuid,numeric,text,text) from public;
revoke all on function public.cancel_sale(uuid,text) from public;
grant execute on function public.record_expense_payment(uuid,numeric,text) to authenticated;
grant execute on function public.mark_expense_incurred(uuid) to authenticated;
grant execute on function public.record_sale(uuid,date,numeric,numeric,text) to authenticated;
grant execute on function public.record_sale_receipt(uuid,numeric,text,text) to authenticated;
grant execute on function public.cancel_sale(uuid,text) to authenticated;
