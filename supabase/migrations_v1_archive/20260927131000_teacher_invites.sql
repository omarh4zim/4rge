-- Migration: teacher_invites
-- Table for one-time admin-issued teacher invite tokens

CREATE TABLE IF NOT EXISTS public.teacher_invites (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  token       TEXT NOT NULL UNIQUE,
  email       TEXT,
  created_by  UUID REFERENCES auth.users(id),
  used_by     UUID REFERENCES auth.users(id),
  used_at     TIMESTAMPTZ,
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.teacher_invites ENABLE ROW LEVEL SECURITY;
-- By default with RLS enabled and no policies, only the service role has access.
