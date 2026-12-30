-- AUTO MARGEM V2 | Commercial vehicle attributes and capital opportunity settings.
-- Enum additions are isolated in this migration so later migrations can safely use them.
alter type public.org_role add value if not exists 'capturer';
alter type public.org_role add value if not exists 'workshop';

alter type public.transaction_kind add value if not exists 'retorno_bancario';
alter type public.transaction_kind add value if not exists 'consorcio';
alter type public.transaction_kind add value if not exists 'warranty_cost';
alter type public.transaction_kind add value if not exists 'commission_payment';

alter table public.organizations
  add column if not exists opportunity_rate numeric(9,6) not null default 0
    check (opportunity_rate between 0 and 100);

alter table public.branches
  add column if not exists opportunity_rate numeric(9,6)
    check (opportunity_rate is null or opportunity_rate between 0 and 100);

alter table public.sales
  add column if not exists delivery_date date;

alter table public.vehicles
  add column if not exists fipe_value numeric(14,2)
    check (fipe_value is null or fipe_value >= 0),
  add column if not exists target_margin numeric(9,6)
    check (target_margin is null or target_margin between 0 and 100),
  add column if not exists is_repasse boolean not null default false;

create index if not exists vehicles_org_repasse_idx
  on public.vehicles(organization_id, branch_id, is_repasse)
  where deleted_at is null and is_repasse = true;

comment on column public.organizations.opportunity_rate is
  'Taxa mensal percentual de custo de oportunidade do capital imobilizado; 0 desabilita o cálculo.';
comment on column public.branches.opportunity_rate is
  'Taxa mensal percentual opcional que sobrescreve a taxa da organização.';
comment on column public.vehicles.fipe_value is
  'Valor de referência FIPE informado/consultado na data da avaliação; não é cotação automática.';
comment on column public.vehicles.target_margin is
  'Margem-alvo percentual usada no simulador de teto de compra.';
comment on column public.vehicles.is_repasse is
  'Indica disponibilidade comercial para repasse entre lojistas.';
