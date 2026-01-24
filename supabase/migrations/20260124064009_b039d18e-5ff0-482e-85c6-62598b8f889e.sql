-- Create table for caching parsed frequency response curves
CREATE TABLE public.curve_cache (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  model_id uuid REFERENCES public.headphone_models(id) ON DELETE CASCADE,
  file_ref text NOT NULL,
  channel text NOT NULL DEFAULT 'L', -- L, R, or combined
  curve_data jsonb NOT NULL DEFAULT '[]', -- Array of {freq, db} points
  source_url text,
  fetched_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(model_id, file_ref, channel)
);

-- Enable RLS
ALTER TABLE public.curve_cache ENABLE ROW LEVEL SECURITY;

-- Anyone can read cached curves
CREATE POLICY "Curves are viewable by everyone"
  ON public.curve_cache
  FOR SELECT
  USING (true);

-- Only admins can manage curve cache
CREATE POLICY "Admins can insert curves"
  ON public.curve_cache
  FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update curves"
  ON public.curve_cache
  FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete curves"
  ON public.curve_cache
  FOR DELETE
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Create indexes for fast lookups
CREATE INDEX idx_curve_cache_model ON public.curve_cache(model_id);
CREATE INDEX idx_curve_cache_file_ref ON public.curve_cache(file_ref);