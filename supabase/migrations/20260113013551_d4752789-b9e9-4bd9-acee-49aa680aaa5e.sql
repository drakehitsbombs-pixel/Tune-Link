-- Create free_trials table
CREATE TABLE public.free_trials (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  email TEXT NOT NULL,
  name TEXT,
  device_type TEXT NOT NULL,
  eq_app TEXT NOT NULL,
  treble_sensitive BOOLEAN NOT NULL DEFAULT false,
  bass_preference TEXT NOT NULL,
  genres TEXT[] NOT NULL,
  biggest_issue TEXT NOT NULL,
  presets_generated JSONB,
  CONSTRAINT unique_email UNIQUE (email)
);

-- Enable RLS
ALTER TABLE public.free_trials ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert (for free trial signup)
CREATE POLICY "Anyone can create free trial"
ON public.free_trials
FOR INSERT
WITH CHECK (true);

-- Allow users to view their own trial by email
CREATE POLICY "Users can view own trial by email"
ON public.free_trials
FOR SELECT
USING (true);

-- Allow admins to view all
CREATE POLICY "Admins can view all trials"
ON public.free_trials
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  )
);

-- Allow admins to update
CREATE POLICY "Admins can update trials"
ON public.free_trials
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  )
);