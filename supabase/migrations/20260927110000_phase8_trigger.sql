-- Phase 8: Add trigger to update total_xp when an xp_events row is inserted

CREATE OR REPLACE FUNCTION update_total_xp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.profiles
  SET total_xp = total_xp + NEW.amount
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_xp_event_inserted ON public.xp_events;
CREATE TRIGGER on_xp_event_inserted
AFTER INSERT ON public.xp_events
FOR EACH ROW
EXECUTE FUNCTION update_total_xp();
