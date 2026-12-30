-- Keep branch-level read/write grants synchronized with organization role changes.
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
 if v_actor_role='admin' and (v_target_role='owner' or p_role in ('owner','admin')) then
  raise exception 'Administrador não pode alterar ou conceder perfil de proprietário/administrador';
 end if;
 if v_target_role='owner' and (p_role<>'owner' or not p_active) then
  select count(*) into v_owners from public.organization_memberships where organization_id=p_org and role='owner' and is_active;
  if v_owners<=1 then raise exception 'A organização precisa manter ao menos um proprietário ativo'; end if;
  if v_actor_role<>'owner' then raise exception 'Somente o proprietário pode alterar outro proprietário'; end if;
 end if;
 update public.organization_memberships set role=p_role,is_active=p_active where organization_id=p_org and user_id=p_user;
 update public.branch_memberships
  set can_read=p_active,can_write=(p_active and p_role<>'viewer')
  where organization_id=p_org and user_id=p_user;
end $$;
revoke all on function public.manage_org_member(uuid,uuid,public.org_role,boolean) from public,anon;
grant execute on function public.manage_org_member(uuid,uuid,public.org_role,boolean) to authenticated;
