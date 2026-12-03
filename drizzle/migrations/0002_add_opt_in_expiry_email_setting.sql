ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS email_expiry_alerts boolean NOT NULL DEFAULT false;