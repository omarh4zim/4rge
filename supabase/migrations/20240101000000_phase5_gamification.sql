-- Phase 5 Gamification Schema

-- Create tables
CREATE TABLE IF NOT EXISTS public.quest_progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quest_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('in_progress', 'completed')),
  draft_code TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, quest_id)
);

CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quest_id TEXT NOT NULL,
  code TEXT NOT NULL,
  passed BOOLEAN NOT NULL,
  duration_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.xp_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quest_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  xp_amount INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, quest_id, reason) -- Prevents double awarding for the same reason on the same quest
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  display_name TEXT,
  total_xp INTEGER DEFAULT 0,
  streak_count INTEGER DEFAULT 0,
  last_streak_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS Policies

ALTER TABLE public.quest_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- quest_progress policies
CREATE POLICY "Users can view their own quest progress" 
ON public.quest_progress FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own quest progress" 
ON public.quest_progress FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own quest progress" 
ON public.quest_progress FOR UPDATE 
USING (auth.uid() = user_id);

-- submissions policies
CREATE POLICY "Users can view their own submissions" 
ON public.submissions FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own submissions" 
ON public.submissions FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- xp_events policies
CREATE POLICY "Users can view their own xp events" 
ON public.xp_events FOR SELECT 
USING (auth.uid() = user_id);

-- Note: Normally, XP generation might be done via a secure serverless function or trigger
-- so users can't artificially grant themselves XP. For this prototype, we'll allow 
-- authenticated inserts, but in production, we should restrict inserts to server-role only.
CREATE POLICY "Users can insert their own xp events (dev only)" 
ON public.xp_events FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- profiles policies
CREATE POLICY "Users can view all profiles" 
ON public.profiles FOR SELECT 
USING (true);

CREATE POLICY "Users can update their own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = id);

-- Function to update total_xp when xp_events is inserted
CREATE OR REPLACE FUNCTION update_total_xp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.profiles
  SET total_xp = total_xp + NEW.xp_amount
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_xp_event_inserted
AFTER INSERT ON public.xp_events
FOR EACH ROW
EXECUTE FUNCTION update_total_xp();
