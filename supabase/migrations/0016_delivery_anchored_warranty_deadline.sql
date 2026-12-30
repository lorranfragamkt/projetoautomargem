-- Guarantee deadline is always delivery date + 90 days; never fall back to sale date.
create or replace function public.validate_warranty_claim_scope()
returns trigger language plpgsql security definer set search_path=public as $$
declare v public.vehicles; s public.sales;
begin
 select * into v from public.vehicles
  where id=new.vehicle_id and organization_id=new.organization_id and branch_id=new.branch_id and deleted_at is null;
 if not found then raise exception 'Veículo da ocorrência não pertence à organização/filial informada'; end if;
 if new.sale_id is not null then
  select * into s from public.sales where id=new.sale_id and organization_id=new.organization_id and vehicle_id=new.vehicle_id;
  if not found then raise exception 'Venda informada não pertence ao veículo/organização'; end if;
  if s.delivery_date is null then raise exception 'A data de entrega deve ser registrada antes de abrir uma ocorrência de garantia legal'; end if;
  new.legal_window_end := s.delivery_date + 90;
 else
  new.legal_window_end := null;
 end if;
 if new.status='resolved' and new.resolved_at is null then new.resolved_at := now(); end if;
 if new.status<>'resolved' then new.resolved_at := null; end if;
 return new;
end $$;
drop trigger if exists warranty_claim_scope_guard on public.warranty_claims;
create trigger warranty_claim_scope_guard
 before insert or update of organization_id,branch_id,vehicle_id,sale_id,status,legal_window_end
 on public.warranty_claims for each row execute function public.validate_warranty_claim_scope();

create or replace function public.refresh_warranty_deadline_after_delivery_change()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.delivery_date is distinct from old.delivery_date then
  update public.warranty_claims
   set legal_window_end=case when new.delivery_date is null then null else new.delivery_date+90 end
   where sale_id=new.id;
 end if;
 return new;
end $$;
drop trigger if exists sales_refresh_warranty_deadline on public.sales;
create trigger sales_refresh_warranty_deadline
 after update of delivery_date on public.sales
 for each row execute function public.refresh_warranty_deadline_after_delivery_change();

revoke all on function public.validate_warranty_claim_scope() from public,anon,authenticated;
revoke all on function public.refresh_warranty_deadline_after_delivery_change() from public,anon,authenticated;
