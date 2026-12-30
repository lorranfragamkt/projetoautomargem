-- Refunds are cash outflows and must not be recorded as positive sale receipts.
create or replace function public.record_sale_receipt(
 p_sale_id uuid,p_amount numeric,p_classification text default 'sale_payment',p_notes text default null
)
returns uuid language plpgsql security definer set search_path=public as $$
declare s public.sales; r uuid; v_received numeric;
begin
 if p_amount is null or p_amount<=0 then raise exception 'Valor deve ser positivo'; end if;
 if p_classification not in ('sale_payment','excess','refund') then raise exception 'Classificação inválida'; end if;
 select * into s from public.sales where id=p_sale_id for update;
 if not found or s.status<>'confirmed' or not public.can_access_branch(s.organization_id,s.branch_id,true) then raise exception 'Venda inválida ou sem permissão'; end if;
 select coalesce(sum(case when classification='sale_payment' then amount when classification='refund' then -amount else 0 end),0)
 into v_received from public.sale_receipts where sale_id=s.id;
 if p_classification='sale_payment' and v_received+p_amount>s.gross_amount then raise exception 'Recebimento excede a venda; classifique o excedente'; end if;
 if p_classification='refund' and p_amount>v_received then raise exception 'Devolução excede o valor líquido recebido'; end if;
 insert into public.sale_receipts(organization_id,branch_id,sale_id,amount,classification,notes,created_by)
 values(s.organization_id,s.branch_id,s.id,p_amount,p_classification,p_notes,auth.uid()) returning id into r;
 insert into public.financial_transactions(organization_id,branch_id,kind,direction,amount,sale_id,receipt_id,description,created_by)
 values(s.organization_id,s.branch_id,case when p_classification='refund' then 'refund'::public.transaction_kind else 'sale_receipt'::public.transaction_kind end,
  case when p_classification='refund' then 'out' else 'in' end,p_amount,s.id,r,
  case when p_classification='refund' then 'Devolução de recebimento de venda' else 'Recebimento de venda' end,auth.uid());
 return r;
end $$;
revoke all on function public.record_sale_receipt(uuid,numeric,text,text) from public,anon;
grant execute on function public.record_sale_receipt(uuid,numeric,text,text) to authenticated;
