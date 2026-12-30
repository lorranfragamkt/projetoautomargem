-- Atomic sale creation with the actual delivery date used by the 90-day warranty window.
create or replace function public.record_sale_with_delivery(p_vehicle_id uuid,p_sale_date date,p_delivery_date date,p_gross_amount numeric,p_variable_costs numeric default 0,p_customer_name text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare v public.vehicles; s uuid;
begin
 if p_gross_amount<=0 or p_variable_costs<0 then raise exception 'Valores inválidos'; end if;
 if p_delivery_date is not null and p_delivery_date<p_sale_date then raise exception 'A data de entrega não pode anteceder a venda'; end if;
 select * into v from public.vehicles where id=p_vehicle_id and deleted_at is null for update;
 if not found or not public.can_access_branch(v.organization_id,v.branch_id,true) then raise exception 'Veículo não encontrado ou sem permissão'; end if;
 if v.status not in ('available','reserved') then raise exception 'Veículo não está disponível para venda'; end if;
 insert into public.sales(organization_id,branch_id,vehicle_id,sale_date,delivery_date,gross_amount,variable_costs,customer_name,created_by)
 values(v.organization_id,v.branch_id,v.id,p_sale_date,p_delivery_date,p_gross_amount,p_variable_costs,p_customer_name,auth.uid()) returning id into s;
 update public.vehicles set status='sold' where id=v.id;
 return s;
end $$;
revoke all on function public.record_sale_with_delivery(uuid,date,date,numeric,numeric,text) from public, anon;
grant execute on function public.record_sale_with_delivery(uuid,date,date,numeric,numeric,text) to authenticated;
