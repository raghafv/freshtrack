DROP POLICY IF EXISTS "users create own tickets" ON public.support_tickets;
CREATE POLICY "users create own tickets" ON public.support_tickets
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND lower(coalesce(user_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

DROP POLICY IF EXISTS "users read own tickets" ON public.support_tickets;
CREATE POLICY "users read own tickets" ON public.support_tickets
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR (
      status <> 'deleted_by_admin'
      AND (
        public.has_role(auth.uid(), 'admin'::public.app_role)
        OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'raghav.goyal909@gmail.com'
      )
    )
  );

DROP POLICY IF EXISTS "admins update tickets" ON public.support_tickets;
CREATE POLICY "admins update tickets" ON public.support_tickets
  FOR UPDATE TO authenticated
  USING (
    status <> 'deleted_by_admin'
    AND (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'raghav.goyal909@gmail.com'
    )
  )
  WITH CHECK (
    status <> 'deleted_by_admin'
    AND (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'raghav.goyal909@gmail.com'
    )
  );

DROP POLICY IF EXISTS "admins read ai usage" ON public.ai_usage_log;
CREATE POLICY "users read own ai usage" ON public.ai_usage_log
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.enforce_pending_product_submission_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    NEW.created_at := now();
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;
  ELSE
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS pending_products_submission_fields_guard ON public.pending_products;
CREATE TRIGGER pending_products_submission_fields_guard
  BEFORE INSERT OR UPDATE ON public.pending_products
  FOR EACH ROW EXECUTE FUNCTION public.enforce_pending_product_submission_fields();

CREATE OR REPLACE FUNCTION public.enforce_pantry_item_created_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
  ELSE
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS pantry_items_created_at_guard ON public.pantry_items;
CREATE TRIGGER pantry_items_created_at_guard
  BEFORE INSERT OR UPDATE ON public.pantry_items
  FOR EACH ROW EXECUTE FUNCTION public.enforce_pantry_item_created_at();