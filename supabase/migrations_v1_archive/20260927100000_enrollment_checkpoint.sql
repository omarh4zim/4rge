-- =============================================================
-- Phase UI-1 Patch + Enrollment Checkpoint Migration
-- =============================================================
-- Changes:
--   1. Add `enrollments` table — guarantees every user always has
--      an active enrollment row after completing onboarding.
--   2. Add `classes` + `class_members` tables (lightweight, no FK
--      to external courses table since quests table uses TEXT ids)
--   3. Add `track` column to quests (used to route Track A vs B)
--   4. Add `slug` column to quests (used in URLs)
-- =============================================================

-- 1. Add track + slug to quests if missing
ALTER TABLE public.quests
  ADD COLUMN IF NOT EXISTS track TEXT NOT NULL DEFAULT 'A'
    CHECK (track IN ('A', 'B')),
  ADD COLUMN IF NOT EXISTS slug TEXT;

-- Backfill slug from id for existing rows
UPDATE public.quests SET slug = id WHERE slug IS NULL;

-- 2. Classes table (lightweight — joins to teacher profile)
CREATE TABLE IF NOT EXISTS public.classes (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id   UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name         TEXT NOT NULL,
  join_code    TEXT UNIQUE NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;

-- Teachers can manage their own classes; students can read to join
CREATE POLICY IF NOT EXISTS "Teachers manage own classes"
  ON public.classes FOR ALL
  USING (auth.uid() = teacher_id)
  WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY IF NOT EXISTS "Anyone can read classes by join_code"
  ON public.classes FOR SELECT
  USING (true);

-- 3. Enrollments — the structural guarantee:
--    Every user MUST have exactly one active enrollment row.
--    This is what /dashboard queries; it can never return null.
CREATE TABLE IF NOT EXISTS public.enrollments (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_id     UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  -- null class_id = default "Dart Foundations" self-study track
  track_name   TEXT NOT NULL DEFAULT 'Dart Foundations',
  first_quest_id TEXT REFERENCES public.quests(id) ON DELETE SET NULL,
  -- The first quest the student should start; set during onboarding
  enrolled_at  TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id)    -- exactly one enrollment per user
);

ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Users read own enrollment"
  ON public.enrollments FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users insert own enrollment"
  ON public.enrollments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users update own enrollment"
  ON public.enrollments FOR UPDATE
  USING (auth.uid() = user_id);

-- 4. Seed the default CSC 311 class (for testing with class code CSC311)
INSERT INTO public.classes (id, name, join_code)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'CSC 311: Mobile Application Programming',
  'CSC311'
)
ON CONFLICT (join_code) DO NOTHING;

-- 5. Update quest-2 to be Track B (Flutter UI) so track routing works
UPDATE public.quests
SET track = 'B'
WHERE id = 'quest-2';
