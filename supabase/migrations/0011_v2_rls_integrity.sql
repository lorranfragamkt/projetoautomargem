-- AUTO MARGEM V2 | Tenant/branch RLS, relationship integrity and lifecycle guards.
alter table public.warranty_claims enable row level security;
alter table public.vehicle_checklists enable row level security;
alter table public.commission_rules enable row level security;
alter table public.commissions enable row level security;

create policy warranty_claims_select on public.warranty_claims
  for select to authenticated using (public.can_access_branch(organization_id,branch_id,false));
create policy warranty_claims_insert on public.warranty_claims
  for insert to authenticated with check (
    public.can_access_branch(organization_id,branch_id,true)
    and public.has_org_role(organization_id,array['owner','admin','manager','finance','workshop']::public.org_role[])
  );
create policy warranty_claims_update on public.warranty_claims
  for update to authenticated using (
    public.can_access_branch(organization_id,branch_id,true)
    and public.has_org_role(organization_id,array['owner','admin','manager','finance','workshop']::public.org_role[])
  ) with check (
    public.can_access_branch(organization_id,branch_id,true)
    and public.has_org_role(organization_id,array['owner','admin','manager','finance','workshop']::public.org_role[])
  );

create policy vehicle_checklists_select on public.vehicle_checklists
  for select to authenticated using (public.can_access_branch(organization_id,branch_id,false));
create policy vehicle_checklists_insert on public.vehicle_checklists
  for insert to authenticated with check (
    public.can_access_branch(organization_id,branch_id,true)
    and public.has_org_role(organization_id,array['owner','admin','manager','sales','capturer','workshop']::public.org_role[])
  );
create policy vehicle_checklists_update on public.vehicle_checklists
  for update to authenticated using (
    public.can_access_branch(organization_id,branch_id,true)
    and public.has_org_role(organization_id,array['owner','admin','manager','sales','capturer','workshop']::public.org_role[])
  ) with check (
    public.can_access_branch(organization_id,branch_id,true)
    and public.has_org_role(organization_id,array['owner','admin','manager','sales','capturer','workshop']::public.org_role[])
  );

create policy commission_rules_select on public.commission_rules
  for select to authenticated using (
    public.is_org_member(organization_id)
    and (branch_id is null or public.can_access_branch(organization_id,branch_id,false))
  );
create policy commission_rules_admin on public.commission_rules
  for all to authenticated using (
    public.has_org_role(organization_id,array['owner','admin','manager','finance']::public.org_role[])
    and (branch_id is null or public.can_access_branch(organization_id,branch_id,true))
  ) with check (
    public.has_org_role(organization_id,array['owner','admin','manager','finance']::public.org_role[])
    and (branch_id is null or public.can_access_branch(organization_id,branch_id,true))
  );

create policy commissions_select on public.commissions
  for select to authenticated using (public.can_access_branch(organization_id,branch_id,false));
create policy commissions_insert on public.commissions
  for insert to authenticated with check (
    public.can_access_branch(organization_id,branch_id,true)
    and public.has_org_role(organization_id,array['owner','admin','manager','finance']::public.org_role[])
  );
create policy commissions_update on public.commissions
  for update to authenticated using (
    public.can_access_branch(organization_id,branch_id,true)
    and public.has_org_role(organization_id,array['owner','admin','manager','finance']::public.org_role[])
  ) with check (
    public.can_access_branch(organization_id,branch_id,true)
    and public.has_org_role(organization_id,array['owner','admin','manager','finance']::public.org_role[])
  );

create or replace function public.validate_warranty_claim_scope()
returns trigger language plpgsql security definer set search_path=public as $$
declare v public.vehicles; s public.sales;
begin
  select * into v from public.vehicles
   where id=new.vehicle_id and organization_id=new.organization_id and branch_id=new.branch_id and deleted_at is null;
  if not found then raise exception 'Veículo da ocorrência não pertence à organização/filial informada'; end if;
  if new.sale_id is not null then
    select * into s from public.sales
     where id=new.sale_id and organization_id=new.organization_id and vehicle_id=new.vehicle_id;
    if not found then raise exception 'Venda informada não pertence ao veículo/organização'; end if;
    if new.legal_window_end is null then
      new.legal_window_end := coalesce(s.delivery_date,s.sale_date) + 90;
    end if;
  end if;
  if new.status='resolved' and new.resolved_at is null then new.resolved_at := now(); end if;
  if new.status<>'resolved' then new.resolved_at := null; end if;
  return new;
end $$;
create trigger warranty_claim_scope_guard
  before insert or update of organization_id,branch_id,vehicle_id,sale_id,status
  on public.warranty_claims for each row execute function public.validate_warranty_claim_scope();

create or replace function public.validate_vehicle_checklist_scope()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if not exists (
    select 1 from public.vehicles v
    where v.id=new.vehicle_id and v.organization_id=new.organization_id
      and v.branch_id=new.branch_id and v.deleted_at is null
  ) then raise exception 'Vistoria deve pertencer a veículo ativo da mesma organização e filial'; end if;
  if new.evidence_document_id is not null and not exists (
    select 1 from public.documents d where d.id=new.evidence_document_id
      and d.organization_id=new.organization_id
      and (d.branch_id is null or d.branch_id=new.branch_id)
  ) then raise exception 'Documento de evidência não pertence à organização/filial'; end if;
  if new.status in ('approved','attention') and new.checked_at is null then new.checked_at := now(); end if;
  return new;
end $$;
create trigger vehicle_checklist_scope_guard
  before insert or update of organization_id,branch_id,vehicle_id,evidence_document_id,status
  on public.vehicle_checklists for each row execute function public.validate_vehicle_checklist_scope();

create or replace function public.validate_commission_rule_scope()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.branch_id is not null and not exists (
    select 1 from public.branches b where b.id=new.branch_id and b.organization_id=new.organization_id
  ) then raise exception 'Filial da regra de comissão não pertence à organização'; end if;
  return new;
end $$;
create trigger commission_rule_scope_guard
  before insert or update of organization_id,branch_id on public.commission_rules
  for each row execute function public.validate_commission_rule_scope();

create or replace function public.validate_commission_scope()
returns trigger language plpgsql security definer set search_path=public as $$
declare s public.sales; v public.vehicles;
begin
  select * into s from public.sales
   where id=new.sale_id and organization_id=new.organization_id and branch_id=new.branch_id and vehicle_id=new.vehicle_id;
  if not found then raise exception 'Comissão deve apontar para venda/veículo da mesma organização e filial'; end if;
  select * into v from public.vehicles where id=new.vehicle_id and organization_id=new.organization_id;
  if not found then raise exception 'Veículo da comissão não pertence à organização'; end if;
  if new.rule_id is not null and not exists (
    select 1 from public.commission_rules r
    where r.id=new.rule_id and r.organization_id=new.organization_id
      and (r.branch_id is null or r.branch_id=new.branch_id)
      and r.beneficiary_role=new.beneficiary_role
  ) then raise exception 'Regra de comissão incompatível'; end if;
  return new;
end $$;
create trigger commission_scope_guard
  before insert or update of organization_id,branch_id,sale_id,vehicle_id,rule_id,beneficiary_role
  on public.commissions for each row execute function public.validate_commission_scope();

create or replace function public.validate_v2_financial_transaction()
returns trigger language plpgsql security definer set search_path=public as $$
declare w public.warranty_claims; c public.commissions;
begin
  if new.warranty_claim_id is not null then
    select * into w from public.warranty_claims
      where id=new.warranty_claim_id and organization_id=new.organization_id
        and branch_id=new.branch_id and vehicle_id=new.vehicle_id;
    if not found then raise exception 'Ocorrência de garantia incompatível com a movimentação'; end if;
    if new.kind<>'warranty_cost' or new.direction<>'out' then
      raise exception 'Custos de garantia devem usar warranty_cost com direção de saída';
    end if;
  end if;
  if new.commission_id is not null then
    select * into c from public.commissions
      where id=new.commission_id and organization_id=new.organization_id
        and branch_id=new.branch_id and vehicle_id=new.vehicle_id;
    if not found then raise exception 'Comissão incompatível com a movimentação'; end if;
    if new.kind<>'commission_payment' or new.direction<>'out' then
      raise exception 'Pagamento de comissão deve usar commission_payment com direção de saída';
    end if;
  end if;
  if new.kind in ('retorno_bancario','consorcio') and
     (new.direction<>'in' or new.sale_id is null or new.vehicle_id is null) then
    raise exception 'Retorno bancário e receita de consórcio devem ser entradas vinculadas a venda e veículo';
  end if;
  return new;
end $$;
create trigger financial_transaction_v2_guard
  before insert on public.financial_transactions
  for each row execute function public.validate_v2_financial_transaction();

create trigger warranty_claims_touch before update on public.warranty_claims
  for each row execute function public.touch_updated_at();
create trigger commission_rules_touch before update on public.commission_rules
  for each row execute function public.touch_updated_at();
create trigger commissions_touch before update on public.commissions
  for each row execute function public.touch_updated_at();

revoke all on function public.validate_warranty_claim_scope() from public;
revoke all on function public.validate_vehicle_checklist_scope() from public;
revoke all on function public.validate_commission_rule_scope() from public;
revoke all on function public.validate_commission_scope() from public;
revoke all on function public.validate_v2_financial_transaction() from public;
