-- AUTO MARGEM | Core multi-tenant schema
create extension if not exists pgcrypto;
create extension if not exists citext;

create type public.org_role as enum ('owner','admin','manager','finance','sales','viewer');
create type public.vehicle_status as enum ('preparation','available','reserved','sold','transferred');
create type public.expense_status as enum ('planned','incurred','paid','reversed');
create type public.sale_status as enum ('confirmed','cancelled');
create type public.transaction_kind as enum ('acquisition','expense_payment','sale_receipt','refund','reversal','opening_balance','transfer');
create type public.document_entity as enum ('vehicle','expense','sale','organization');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  slug citext not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.branches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, id)
);
create table public.organization_memberships (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.org_role not null default 'viewer',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (organization_id,user_id)
);
create table public.branch_memberships (
  organization_id uuid not null,
  branch_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  can_read boolean not null default true,
  can_write boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (branch_id,user_id),
  foreign key (organization_id,branch_id) references public.branches(organization_id,id) on delete cascade
);
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid not null,
  internal_code text not null,
  plate text,
  brand text not null,
  model text not null,
  model_year integer,
  color text,
  acquisition_date date not null default current_date,
  acquisition_amount numeric(14,2) not null check (acquisition_amount >= 0),
  status public.vehicle_status not null default 'preparation',
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  foreign key (organization_id,branch_id) references public.branches(organization_id,id),
  unique (organization_id,internal_code),
  check (plate is null or length(plate) between 7 and 8)
);
create unique index vehicles_org_plate_unique on public.vehicles(organization_id, upper(plate)) where plate is not null and deleted_at is null;
create table public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  is_system boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, name)
);
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid not null,
  vehicle_id uuid references public.vehicles(id) on delete restrict,
  category_id uuid references public.expense_categories(id) on delete restrict,
  description text not null,
  amount numeric(14,2) not null check (amount > 0),
  expense_date date not null default current_date,
  due_date date,
  status public.expense_status not null default 'incurred',
  is_vehicle_direct boolean not null default true,
  planned_at timestamptz,
  incurred_at timestamptz,
  paid_at timestamptz,
  reversed_at timestamptz,
  reversal_reason text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id,branch_id) references public.branches(organization_id,id)
);
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid not null,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  status public.sale_status not null default 'confirmed',
  sale_date date not null default current_date,
  gross_amount numeric(14,2) not null check (gross_amount > 0),
  variable_costs numeric(14,2) not null default 0 check (variable_costs >= 0),
  customer_name text,
  notes text,
  cancelled_at timestamptz,
  cancellation_reason text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (organization_id,branch_id) references public.branches(organization_id,id)
);
create unique index one_active_sale_per_vehicle on public.sales(vehicle_id) where status='confirmed';
create table public.sale_receipts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid not null,
  sale_id uuid not null references public.sales(id) on delete restrict,
  amount numeric(14,2) not null check (amount > 0),
  received_at timestamptz not null default now(),
  classification text not null default 'sale_payment' check (classification in ('sale_payment','excess','refund')),
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (organization_id,branch_id) references public.branches(organization_id,id)
);
create table public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid not null,
  kind public.transaction_kind not null,
  direction text not null check (direction in ('in','out')),
  amount numeric(14,2) not null check (amount > 0),
  occurred_at timestamptz not null default now(),
  vehicle_id uuid references public.vehicles(id) on delete restrict,
  expense_id uuid references public.expenses(id) on delete restrict,
  sale_id uuid references public.sales(id) on delete restrict,
  receipt_id uuid references public.sale_receipts(id) on delete restrict,
  idempotency_key text,
  description text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (organization_id,branch_id) references public.branches(organization_id,id),
  unique (organization_id,idempotency_key)
);
create index financial_transactions_org_branch_date on public.financial_transactions(organization_id,branch_id,occurred_at desc);
create index expenses_vehicle_status on public.expenses(vehicle_id,status);
create index vehicles_org_branch_status on public.vehicles(organization_id,branch_id,status) where deleted_at is null;
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid,
  entity_type public.document_entity not null,
  entity_id uuid not null,
  bucket_id text not null default 'auto-margem-documents',
  object_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes between 1 and 20971520),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (organization_id,branch_id) references public.branches(organization_id,id)
);
create table public.audit_logs (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid,
  actor_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now(),
  foreign key (organization_id,branch_id) references public.branches(organization_id,id)
);

create or replace function public.is_org_member(p_org uuid)
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.organization_memberships m where m.organization_id=p_org and m.user_id=auth.uid() and m.is_active);
$$;
create or replace function public.has_org_role(p_org uuid, p_roles public.org_role[])
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.organization_memberships m where m.organization_id=p_org and m.user_id=auth.uid() and m.is_active and m.role=any(p_roles));
$$;
create or replace function public.can_access_branch(p_org uuid,p_branch uuid,p_write boolean default false)
returns boolean language sql stable security definer set search_path=public as $$
 select public.has_org_role(p_org,array['owner','admin']::public.org_role[])
 or exists(select 1 from public.branch_memberships b join public.organization_memberships m using(organization_id,user_id)
 where b.organization_id=p_org and b.branch_id=p_branch and b.user_id=auth.uid() and b.can_read and m.is_active and (not p_write or b.can_write));
$$;
alter table public.organizations enable row level security;
alter table public.branches enable row level security;
alter table public.organization_memberships enable row level security;
alter table public.branch_memberships enable row level security;
alter table public.vehicles enable row level security;
alter table public.expense_categories enable row level security;
alter table public.expenses enable row level security;
alter table public.sales enable row level security;
alter table public.sale_receipts enable row level security;
alter table public.financial_transactions enable row level security;
alter table public.documents enable row level security;
alter table public.audit_logs enable row level security;

create policy org_select on public.organizations for select using(public.is_org_member(id));
create policy org_update on public.organizations for update using(public.has_org_role(id,array['owner','admin']::public.org_role[])) with check(public.has_org_role(id,array['owner','admin']::public.org_role[]));
create policy branches_select on public.branches for select using(public.can_access_branch(organization_id,id,false));
create policy branches_write on public.branches for all using(public.has_org_role(organization_id,array['owner','admin']::public.org_role[])) with check(public.has_org_role(organization_id,array['owner','admin']::public.org_role[]));
create policy org_members_select on public.organization_memberships for select using(public.is_org_member(organization_id));
create policy org_members_admin on public.organization_memberships for all using(public.has_org_role(organization_id,array['owner','admin']::public.org_role[])) with check(public.has_org_role(organization_id,array['owner','admin']::public.org_role[]));
create policy branch_members_select on public.branch_memberships for select using(public.is_org_member(organization_id));
create policy branch_members_admin on public.branch_memberships for all using(public.has_org_role(organization_id,array['owner','admin']::public.org_role[])) with check(public.has_org_role(organization_id,array['owner','admin']::public.org_role[]));
create policy vehicles_access on public.vehicles for select using(public.can_access_branch(organization_id,branch_id,false) and deleted_at is null);
create policy vehicles_insert on public.vehicles for insert with check(public.can_access_branch(organization_id,branch_id,true));
create policy vehicles_update on public.vehicles for update using(public.can_access_branch(organization_id,branch_id,true)) with check(public.can_access_branch(organization_id,branch_id,true));
create policy categories_access on public.expense_categories for select using(public.is_org_member(organization_id));
create policy categories_admin on public.expense_categories for all using(public.has_org_role(organization_id,array['owner','admin','manager','finance']::public.org_role[])) with check(public.has_org_role(organization_id,array['owner','admin','manager','finance']::public.org_role[]));
create policy expenses_access on public.expenses for select using(public.can_access_branch(organization_id,branch_id,false));
create policy expenses_insert on public.expenses for insert with check(public.can_access_branch(organization_id,branch_id,true));
create policy expenses_update on public.expenses for update using(public.can_access_branch(organization_id,branch_id,true)) with check(public.can_access_branch(organization_id,branch_id,true));
create policy sales_access on public.sales for select using(public.can_access_branch(organization_id,branch_id,false));
create policy sales_insert on public.sales for insert with check(public.can_access_branch(organization_id,branch_id,true));
create policy sales_update on public.sales for update using(public.can_access_branch(organization_id,branch_id,true)) with check(public.can_access_branch(organization_id,branch_id,true));
create policy receipts_access on public.sale_receipts for select using(public.can_access_branch(organization_id,branch_id,false));
create policy receipts_insert on public.sale_receipts for insert with check(public.can_access_branch(organization_id,branch_id,true));
create policy transactions_access on public.financial_transactions for select using(public.can_access_branch(organization_id,branch_id,false));
create policy transactions_insert on public.financial_transactions for insert with check(public.can_access_branch(organization_id,branch_id,true));
create policy documents_access on public.documents for select using(public.is_org_member(organization_id) and (branch_id is null or public.can_access_branch(organization_id,branch_id,false)));
create policy documents_insert on public.documents for insert with check(public.is_org_member(organization_id) and (branch_id is null or public.can_access_branch(organization_id,branch_id,true)));
create policy audit_access on public.audit_logs for select using(public.has_org_role(organization_id,array['owner','admin','manager','finance']::public.org_role[]) and (branch_id is null or public.can_access_branch(organization_id,branch_id,false)));
