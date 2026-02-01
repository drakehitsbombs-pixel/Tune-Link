-- Fix PUBLIC_DATA_EXPOSURE: free_trials table SELECT policy is too permissive
-- Drop the existing overly permissive policy
DROP POLICY IF EXISTS "Users can view own trial by email" ON public.free_trials;

-- Create a restrictive policy that only allows users to see their own trial by email
CREATE POLICY "Users can view own trial by email"
ON public.free_trials
FOR SELECT
USING (
  email = (current_setting('request.jwt.claims', true)::json->>'email')
  OR public.has_role(auth.uid(), 'admin'::app_role)
);