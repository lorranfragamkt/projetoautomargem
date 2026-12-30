-- Branch transfers are explicit events; financial ownership moves only when requested.
create table public.vehicle_branch_transfers(
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete restrict,
 vehicle_id uuid not null references public.vehicles(id) on delete restrict,
 from_branch_id uuid not null,
 to_branch_id uuid not null,
 transfer_open_expenses boolean not null default false,
 notes text,
 transferred_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 foreign key(organization_id,from_branch_id) references public.branches(organization_id,id),
 foreign key(organization_id,to_branch_id) references public.branches(organization_id,id),
 check(from_branch_id<>to_branch_id)
);
alter table public.vehicle_branch_transfers enable row level security;
create policy vehicle_transfers_select on public.vehicle_branch_transfers for select using(public.can_access_branch(organization_id,from_branch_id,false) or public.can_access_branch(organization_id,to_branch_id,false));
create or replace function public.transfer_vehicle_branch(p_vehicle_id uuid,p_target_branch_id uuid,p_transfer_open_expenses boolean default false,p_notes text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare v public.vehicles; v_target public.branches; v_event uuid;
begin
 select * into v from public.vehicles where id=p_vehicle_id and deleted_at is null for update;
 if not found then raise exception 'Veículo não encontrado'; end if;
 if not public.can_access_branch(v.organization_id,v.branch_id,true) then raise exception 'Sem permissão na filial de origem'; end if;
 select * into v_target from public.branches where id=p_target_branch_id and organization_id=v.organization_id and is_active;
 if not found then raise exception 'Filial de destino inválida ou inativa'; end if;
 if not public.can_access_branch(v.organization_id,p_target_branch_id,true) then raise exception 'Sem permissão na filial de destino'; end if;
 if v.branch_id=p_target_branch_id then raise exception 'O veículo já pertence à filial selecionada'; end if;
 insert into public.vehicle_branch_transfers(organization_id,vehicle_id,from_branch_id,to_branch_id,transfer_open_expenses,notes,transferred_by)
 values(v.organization_id,v.id,v.branch_id,p_target_branch_id,p_transfer_open_expenses,nullif(trim(p_notes),''),auth.uid()) returning id into v_event;
 update public.vehicles set branch_id=p_target_branch_id where id=v.id;
 if p_transfer_open_expenses then
   update public.expenses set branch_id=p_target_branch_id
   where vehicle_id=v.id and status in ('planned','incurred','partially_paid');
 end if;
 return v_event;
end $$;
revoke all on function public.transfer_vehicle_branch(uuid,uuid,boolean,text) from public;
grant execute on function public.transfer_vehicle_branch(uuid,uuid,boolean,text) to authenticated;
