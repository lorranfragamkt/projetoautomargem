-- AUTO MARGEM V2 | Warranty, inspection and commission domain tables.
create table public.warranty_claims (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid not null,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  sale_id uuid references public.sales(id) on delete restrict,
  claim_number text not null,
  opened_at timestamptz not null default now(),
  reported_at timestamptz not null default now(),
  legal_window_end date,
  status text not null default 'open'
    check (status in ('open','in_analysis','authorized','in_repair','resolved','denied','cancelled')),
  issue_description text not null check (length(trim(issue_description)) between 3 and 4000),
  diagnosis text,
  resolution text,
  supplier_name text,
  parts_cost numeric(14,2) not null default 0 check (parts_cost >= 0),
  labor_cost numeric(14,2) not null default 0 check (labor_cost >= 0),
  other_cost numeric(14,2) not null default 0 check (other_cost >= 0),
  total_cost numeric(14,2) generated always as (parts_cost + labor_cost + other_cost) stored,
  resolved_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id,branch_id) references public.branches(organization_id,id),
  unique (organization_id,claim_number)
);
create index warranty_claims_vehicle_idx on public.warranty_claims(vehicle_id,reported_at desc);
create index warranty_claims_branch_status_idx on public.warranty_claims(organization_id,branch_id,status,reported_at desc);

create table public.vehicle_checklists (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid not null,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  inspection_id uuid not null default gen_random_uuid(),
  item_key text not null check (length(trim(item_key)) between 1 and 80),
  item_label text not null check (length(trim(item_label)) between 1 and 160),
  status text not null default 'pending' check (status in ('pending','approved','attention','not_applicable')),
  notes text,
  evidence_document_id uuid references public.documents(id) on delete set null,
  checked_by uuid references auth.users(id),
  checked_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (organization_id,branch_id) references public.branches(organization_id,id),
  unique (inspection_id,item_key)
);
create index vehicle_checklists_vehicle_idx on public.vehicle_checklists(vehicle_id,created_at desc);
create index vehicle_checklists_inspection_idx on public.vehicle_checklists(inspection_id,item_key);

create table public.commission_rules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid,
  beneficiary_role text not null check (beneficiary_role in ('sales','capturer')),
  calculation_basis text not null default 'sale_amount'
    check (calculation_basis in ('sale_amount','contribution_result')),
  calculation_type text not null default 'percentage'
    check (calculation_type in ('percentage','fixed')),
  rate numeric(12,6) not null check (rate >= 0),
  is_active boolean not null default true,
  effective_from date not null default current_date,
  effective_until date,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id,branch_id) references public.branches(organization_id,id),
  check (effective_until is null or effective_until >= effective_from),
  check (calculation_type <> 'percentage' or rate <= 100)
);
create index commission_rules_scope_idx
  on public.commission_rules(organization_id,branch_id,beneficiary_role,is_active,effective_from desc);

create table public.commissions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  branch_id uuid not null,
  sale_id uuid not null references public.sales(id) on delete restrict,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  rule_id uuid references public.commission_rules(id) on delete set null,
  beneficiary_user_id uuid not null references auth.users(id) on delete restrict,
  beneficiary_role text not null check (beneficiary_role in ('sales','capturer')),
  calculation_basis text not null check (calculation_basis in ('sale_amount','contribution_result')),
  base_amount numeric(14,2) not null check (base_amount >= 0),
  rate numeric(12,6) not null check (rate >= 0),
  amount numeric(14,2) not null check (amount >= 0),
  status text not null default 'pending' check (status in ('pending','approved','paid','cancelled')),
  earned_at timestamptz not null default now(),
  approved_at timestamptz,
  paid_at timestamptz,
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id,branch_id) references public.branches(organization_id,id),
  unique (sale_id,beneficiary_user_id,beneficiary_role)
);
create index commissions_branch_status_idx on public.commissions(organization_id,branch_id,status,earned_at desc);
create index commissions_sale_idx on public.commissions(sale_id);

alter table public.financial_transactions
  add column if not exists warranty_claim_id uuid references public.warranty_claims(id) on delete restrict,
  add column if not exists commission_id uuid references public.commissions(id) on delete restrict;

create index financial_transactions_warranty_idx
  on public.financial_transactions(warranty_claim_id) where warranty_claim_id is not null;
create index financial_transactions_commission_idx
  on public.financial_transactions(commission_id) where commission_id is not null;

comment on table public.warranty_claims is
  'Ocorrências de garantia/pós-venda. Os custos devem ser refletidos no resultado do ciclo do veículo.';
comment on column public.warranty_claims.legal_window_end is
  'Data-limite operacional de referência: data de entrega da venda + 90 dias; não substitui análise jurídica do caso.';
comment on table public.vehicle_checklists is
  'Itens de vistoria agrupados por inspection_id, com evidências opcionais.';
comment on table public.commissions is
  'Comissões calculadas e congeladas por venda, com base, regra e valor históricos.';
