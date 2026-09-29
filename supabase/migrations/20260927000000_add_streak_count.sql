-- Add streak_count to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS streak_count INTEGER DEFAULT 0;

-- Update the update_total_xp trigger to also increment streak_count
CREATE OR REPLACE FUNCTION update_total_xp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.profiles
  SET 
    total_xp = COALESCE(total_xp, 0) + NEW.amount,
    streak_count = GREATEST(COALESCE(streak_count, 0), 1)
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
