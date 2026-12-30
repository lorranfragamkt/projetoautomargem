-- AUTO MARGEM V2 | Atomic commission snapshot and settlement.
create or replace function public.create_commission_snapshot(
 p_sale_id uuid, p_beneficiary_user_id uuid, p_beneficiary_role text, p_rule_id uuid
)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_sale public.sales; v_vehicle public.vehicles; v_rule public.commission_rules;
 v_base numeric(14,2); v_amount numeric(14,2); v_id uuid; v_expenses numeric(14,2);
begin
 if auth.uid() is null then raise exception 'Autenticação obrigatória'; end if;
 if p_beneficiary_role not in ('sales','capturer') then raise exception 'Papel de beneficiário inválido'; end if;
 select * into v_sale from public.sales where id=p_sale_id and status='confirmed' for update;
 if not found or not public.can_access_branch(v_sale.organization_id,v_sale.branch_id,true)
    or not public.has_org_role(v_sale.organization_id,array['owner','admin','manager','finance']::public.org_role[]) then
   raise exception 'Venda não encontrada ou sem permissão para comissionar';
 end if;
 select * into v_vehicle from public.vehicles where id=v_sale.vehicle_id and organization_id=v_sale.organization_id;
 if not found then raise exception 'Veículo da venda não encontrado'; end if;
 if not exists(select 1 from public.organization_memberships m where m.organization_id=v_sale.organization_id and m.user_id=p_beneficiary_user_id and m.is_active) then
   raise exception 'Beneficiário não é membro ativo da organização';
 end if;
 select * into v_rule from public.commission_rules r
  where r.id=p_rule_id and r.organization_id=v_sale.organization_id
    and (r.branch_id is null or r.branch_id=v_sale.branch_id)
    and r.beneficiary_role=p_beneficiary_role and r.is_active
    and r.effective_from<=v_sale.sale_date
    and (r.effective_until is null or r.effective_until>=v_sale.sale_date);
 if not found then raise exception 'Regra de comissão inexistente, inativa ou fora da vigência da venda'; end if;
 if v_rule.calculation_basis='sale_amount' then v_base:=v_sale.gross_amount;
 else
  select coalesce(sum(e.amount),0) into v_expenses from public.expenses e
   where e.vehicle_id=v_vehicle.id and e.status in ('incurred','partially_paid','paid');
  v_base:=greatest(0,v_sale.gross_amount-v_sale.variable_costs-v_vehicle.acquisition_amount-v_expenses);
 end if;
 v_amount:=case when v_rule.calculation_type='percentage' then round(v_base*v_rule.rate/100,2) else round(v_rule.rate,2) end;
 insert into public.commissions(organization_id,branch_id,sale_id,vehicle_id,rule_id,beneficiary_user_id,beneficiary_role,calculation_basis,base_amount,rate,amount,status,earned_at,created_by)
 values(v_sale.organization_id,v_sale.branch_id,v_sale.id,v_vehicle.id,v_rule.id,p_beneficiary_user_id,p_beneficiary_role,v_rule.calculation_basis,v_base,v_rule.rate,v_amount,'pending',now(),auth.uid())
 on conflict(sale_id,beneficiary_user_id,beneficiary_role) do update set rule_id=public.commissions.rule_id
 returning id into v_id;
 return v_id;
end $$;

create or replace function public.pay_commission(p_commission_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare c public.commissions; v_tx uuid;
begin
 if auth.uid() is null then raise exception 'Autenticação obrigatória'; end if;
 select * into c from public.commissions where id=p_commission_id for update;
 if not found or not public.can_access_branch(c.organization_id,c.branch_id,true)
    or not public.has_org_role(c.organization_id,array['owner','admin','manager','finance']::public.org_role[]) then
   raise exception 'Comissão não encontrada ou sem permissão';
 end if;
 if c.status='paid' then
  select id into v_tx from public.financial_transactions where commission_id=c.id and kind='commission_payment' limit 1;
  if v_tx is not null then return v_tx; end if;
  raise exception 'Comissão marcada como paga sem movimento financeiro correspondente';
 end if;
 if c.status='cancelled' then raise exception 'Comissão cancelada não pode ser paga'; end if;
 insert into public.financial_transactions(organization_id,branch_id,kind,direction,amount,vehicle_id,sale_id,commission_id,idempotency_key,description,created_by)
 values(c.organization_id,c.branch_id,'commission_payment','out',c.amount,c.vehicle_id,c.sale_id,c.id,'commission-payment:'||c.id::text,'Pagamento de comissão - '||c.beneficiary_role,auth.uid())
 on conflict(organization_id,idempotency_key) do update set idempotency_key=excluded.idempotency_key
 returning id into v_tx;
 update public.commissions set status='paid',paid_at=now(),approved_at=coalesce(approved_at,now()) where id=c.id;
 return v_tx;
end $$;
revoke all on function public.create_commission_snapshot(uuid,uuid,text,uuid) from public, anon;
revoke all on function public.pay_commission(uuid) from public, anon;
grant execute on function public.create_commission_snapshot(uuid,uuid,text,uuid) to authenticated;
grant execute on function public.pay_commission(uuid) to authenticated;
