-- Fix idempotent commission snapshot creation without rewriting historical snapshots.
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
 select * into v_rule from public.commission_rules r where r.id=p_rule_id and r.organization_id=v_sale.organization_id
  and (r.branch_id is null or r.branch_id=v_sale.branch_id) and r.beneficiary_role=p_beneficiary_role
  and r.is_active and r.effective_from<=v_sale.sale_date and (r.effective_until is null or r.effective_until>=v_sale.sale_date);
 if not found then raise exception 'Regra de comissão inexistente, inativa ou fora da vigência da venda'; end if;
 if v_rule.calculation_basis='sale_amount' then v_base:=v_sale.gross_amount;
 else
  select coalesce(sum(e.amount),0) into v_expenses from public.expenses e where e.vehicle_id=v_vehicle.id and e.status in ('incurred','partially_paid','paid');
  v_base:=greatest(0,v_sale.gross_amount-v_sale.variable_costs-v_vehicle.acquisition_amount-v_expenses);
 end if;
 v_amount:=case when v_rule.calculation_type='percentage' then round(v_base*v_rule.rate/100,2) else round(v_rule.rate,2) end;
 insert into public.commissions(organization_id,branch_id,sale_id,vehicle_id,rule_id,beneficiary_user_id,beneficiary_role,calculation_basis,base_amount,rate,amount,status,earned_at,created_by)
 values(v_sale.organization_id,v_sale.branch_id,v_sale.id,v_vehicle.id,v_rule.id,p_beneficiary_user_id,p_beneficiary_role,v_rule.calculation_basis,v_base,v_rule.rate,v_amount,'pending',now(),auth.uid())
 on conflict(sale_id,beneficiary_user_id,beneficiary_role) do nothing returning id into v_id;
 if v_id is null then
  select id into v_id from public.commissions where sale_id=v_sale.id and beneficiary_user_id=p_beneficiary_user_id and beneficiary_role=p_beneficiary_role;
 end if;
 return v_id;
end $$;
revoke all on function public.create_commission_snapshot(uuid,uuid,text,uuid) from public, anon;
grant execute on function public.create_commission_snapshot(uuid,uuid,text,uuid) to authenticated;
