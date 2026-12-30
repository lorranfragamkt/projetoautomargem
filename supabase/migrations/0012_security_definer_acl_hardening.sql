-- Restrict SECURITY DEFINER entry points to authenticated callers and keep trigger-only routines private.
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS signature
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.prosecdef
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.signature);
  END LOOP;
END $$;

-- RLS predicates must remain executable by authenticated sessions.
GRANT EXECUTE ON FUNCTION public.is_org_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_org_role(uuid, public.org_role[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_branch(uuid, uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_storage_path(text, boolean) TO authenticated;

-- Explicit application RPCs. Each performs its own membership/branch authorization.
GRANT EXECUTE ON FUNCTION public.bootstrap_organization(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.manage_org_member(uuid, uuid, public.org_role, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_sale(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_vehicle_if_unlinked(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_expense_incurred(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_expense_payment(uuid, numeric, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_sale(uuid, date, numeric, numeric, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_sale_receipt(uuid, numeric, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reverse_expense(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transfer_vehicle_branch(uuid, uuid, boolean, text) TO authenticated;

ALTER FUNCTION public.prevent_ledger_mutation() SET search_path = public;
ALTER FUNCTION public.touch_updated_at() SET search_path = public;
