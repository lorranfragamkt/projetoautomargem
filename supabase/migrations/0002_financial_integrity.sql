-- Enforce branch scope, immutable ledger and lifecycle invariants.
create or replace function public.lock_direct_expense_vehicle()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_org uuid; v_branch uuid;
begin
 if new.vehicle_id is not null and new.is_vehicle_direct then
   select organization_id,branch_id into v_org,v_branch from public.vehicles where id=new.vehicle_id and deleted_at is null;
   if not found then raise exception 'Veículo não encontrado ou inativo'; end if;
   if new.organization_id<>v_org then raise exception 'Veículo pertence a outra organização'; end if;
   if new.branch_id<>v_branch then raise exception 'Despesa direta deve acompanhar a filial operacional do veículo'; end if;
 end if;
 return new;
end $$;
create trigger expenses_lock_vehicle before insert or update of vehicle_id,branch_id,organization_id,is_vehicle_direct on public.expenses for each row execute function public.lock_direct_expense_vehicle();

create or replace function public.validate_financial_transaction_origin()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if not public.can_access_branch(new.organization_id,new.branch_id,true) then raise exception 'Sem permissão para movimentar esta filial'; end if;
 if new.vehicle_id is not null and not exists(select 1 from public.vehicles v where v.id=new.vehicle_id and v.organization_id=new.organization_id) then raise exception 'Veículo incompatível com a organização'; end if;
 if new.expense_id is not null and not exists(select 1 from public.expenses e where e.id=new.expense_id and e.organization_id=new.organization_id) then raise exception 'Despesa incompatível com a organização'; end if;
 if new.sale_id is not null and not exists(select 1 from public.sales s where s.id=new.sale_id and s.organization_id=new.organization_id) then raise exception 'Venda incompatível com a organização'; end if;
 return new;
end $$;
create trigger financial_transaction_validate before insert on public.financial_transactions for each row execute function public.validate_financial_transaction_origin();

create or replace function public.prevent_ledger_mutation()
returns trigger language plpgsql as $$
begin raise exception 'Livro financeiro é imutável; registre estorno e novo lançamento'; end $$;
create trigger financial_transactions_immutable before update or delete on public.financial_transactions for each row execute function public.prevent_ledger_mutation();

create or replace function public.prevent_vehicle_delete_with_movements()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if exists(select 1 from public.expenses where vehicle_id=old.id)
 or exists(select 1 from public.sales where vehicle_id=old.id)
 or exists(select 1 from public.financial_transactions where vehicle_id=old.id)
 then raise exception 'Não é permitido excluir veículo com movimentações vinculadas'; end if;
 return old;
end $$;
create trigger vehicles_no_delete_with_movements before delete on public.vehicles for each row execute function public.prevent_vehicle_delete_with_movements();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
create trigger organizations_touch before update on public.organizations for each row execute function public.touch_updated_at();
create trigger vehicles_touch before update on public.vehicles for each row execute function public.touch_updated_at();
create trigger expenses_touch before update on public.expenses for each row execute function public.touch_updated_at();

create or replace function public.bootstrap_organization(p_name text,p_slug text,p_branch_name text default 'Matriz')
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_org uuid; v_branch uuid;
begin
 if auth.uid() is null then raise exception 'Autenticação obrigatória'; end if;
 insert into public.organizations(name,slug) values(trim(p_name),lower(trim(p_slug))) returning id into v_org;
 insert into public.branches(organization_id,name) values(v_org,trim(p_branch_name)) returning id into v_branch;
 insert into public.organization_memberships(organization_id,user_id,role) values(v_org,auth.uid(),'owner');
 insert into public.branch_memberships(organization_id,branch_id,user_id,can_read,can_write) values(v_org,v_branch,auth.uid(),true,true);
 insert into public.expense_categories(organization_id,name,is_system) values
 (v_org,'Preparação',true),(v_org,'Manutenção',true),(v_org,'Documentação',true),(v_org,'Transporte',true),(v_org,'Comercial',true),(v_org,'Administrativa',true);
 return jsonb_build_object('organization_id',v_org,'branch_id',v_branch);
end $$;
revoke all on function public.bootstrap_organization(text,text,text) from public;
grant execute on function public.bootstrap_organization(text,text,text) to authenticated;

-- Arquivamento protegido: preserva o histórico e bloqueia veículos com vínculos financeiros.
create or replace function public.delete_vehicle_if_unlinked(p_vehicle_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v public.vehicles;
begin
 select * into v from public.vehicles where id=p_vehicle_id and deleted_at is null for update;
 if not found then raise exception 'Veículo não encontrado ou já arquivado'; end if;
 if not public.can_access_branch(v.organization_id,v.branch_id,true) then raise exception 'Sem permissão para arquivar este veículo'; end if;
 if exists(select 1 from public.expenses where vehicle_id=v.id) or exists(select 1 from public.sales where vehicle_id=v.id) or exists(select 1 from public.financial_transactions where vehicle_id=v.id) then
  raise exception 'Não é possível excluir: este veículo possui despesas, vendas ou movimentações financeiras vinculadas';
 end if;
 update public.vehicles set deleted_at=now() where id=v.id;
end $$;
revoke all on function public.delete_vehicle_if_unlinked(uuid) from public;
grant execute on function public.delete_vehicle_if_unlinked(uuid) to authenticated;

-- Arquivamento protegido: preserva o histórico e bloqueia veículos com vínculos financeiros.
create or replace function public.delete_vehicle_if_unlinked(p_vehicle_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v public.vehicles;
begin
 select * into v from public.vehicles where id=p_vehicle_id and deleted_at is null for update;
 if not found then raise exception 'Veículo não encontrado ou já arquivado'; end if;
 if not public.can_access_branch(v.organization_id,v.branch_id,true) then raise exception 'Sem permissão para arquivar este veículo'; end if;
 if exists(select 1 from public.expenses where vehicle_id=v.id) or exists(select 1 from public.sales where vehicle_id=v.id) or exists(select 1 from public.financial_transactions where vehicle_id=v.id) then
  raise exception 'Não é possível excluir: este veículo possui despesas, vendas ou movimentações financeiras vinculadas';
 end if;
 update public.vehicles set deleted_at=now() where id=v.id;
end $$;
revoke all on function public.delete_vehicle_if_unlinked(uuid) from public;
grant execute on function public.delete_vehicle_if_unlinked(uuid) to authenticated;

-- Member management is performed through role-checked operations.
drop policy if exists org_members_admin on public.organization_memberships;
create policy org_members_admin_delete on public.organization_memberships for delete
 using(public.has_org_role(organization_id,array['owner','admin']::public.org_role[]));

create or replace function public.manage_org_member(p_org uuid,p_user uuid,p_role public.org_role,p_active boolean)
returns void language plpgsql security definer set search_path=public as $$
declare v_actor_role public.org_role; v_target_role public.org_role; v_owners integer;
begin
 select role into v_actor_role from public.organization_memberships
 where organization_id=p_org and user_id=auth.uid() and is_active;
 if v_actor_role is null or v_actor_role not in ('owner','admin') then raise exception 'Sem permissão para administrar membros'; end if;
 select role into v_target_role from public.organization_memberships
 where organization_id=p_org and user_id=p_user for update;
 if not found then raise exception 'Membro não encontrado'; end if;
 if v_actor_role='admin' and (v_target_role='owner' or p_role in ('owner','admin')) then raise exception 'Administrador não pode alterar ou conceder perfil de proprietário/administrador'; end if;
 if v_target_role='owner' and (p_role<>'owner' or not p_active) then
  select count(*) into v_owners from public.organization_memberships where organization_id=p_org and role='owner' and is_active;
  if v_owners<=1 then raise exception 'A organização precisa manter ao menos um proprietário ativo'; end if;
  if v_actor_role<>'owner' then raise exception 'Somente o proprietário pode alterar outro proprietário'; end if;
 end if;
 update public.organization_memberships set role=p_role,is_active=p_active where organization_id=p_org and user_id=p_user;
end $$;
revoke all on function public.manage_org_member(uuid,uuid,public.org_role,boolean) from public;
grant execute on function public.manage_org_member(uuid,uuid,public.org_role,boolean) to authenticated;
