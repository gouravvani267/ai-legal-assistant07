-- Fix the search path security warning for the update function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql 
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;