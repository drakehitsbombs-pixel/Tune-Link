-- Create table for storing normalized headphone models from Squiglink
CREATE TABLE public.headphone_models (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  brand_name text NOT NULL,
  model_name text NOT NULL,
  full_name text NOT NULL,
  type text NOT NULL DEFAULT 'unknown',
  file_refs text[] NOT NULL DEFAULT '{}',
  suffix_labels text[] DEFAULT '{}',
  price text,
  shop_link text,
  review_score text,
  review_link text,
  preferred_shop text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(brand_name, model_name)
);

-- Create index metadata table for tracking sync status
CREATE TABLE public.index_metadata (
  id text PRIMARY KEY DEFAULT 'squiglink',
  last_synced_at timestamp with time zone,
  model_count integer DEFAULT 0,
  sync_status text DEFAULT 'idle',
  sync_error text,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Insert initial metadata row
INSERT INTO public.index_metadata (id, sync_status) VALUES ('squiglink', 'idle');

-- Enable RLS on both tables
ALTER TABLE public.headphone_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.index_metadata ENABLE ROW LEVEL SECURITY;

-- Headphone models are readable by everyone
CREATE POLICY "Headphone models are viewable by everyone"
  ON public.headphone_models
  FOR SELECT
  USING (true);

-- Only admins can modify headphone models
CREATE POLICY "Admins can insert headphone models"
  ON public.headphone_models
  FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update headphone models"
  ON public.headphone_models
  FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete headphone models"
  ON public.headphone_models
  FOR DELETE
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Index metadata is readable by everyone
CREATE POLICY "Index metadata is viewable by everyone"
  ON public.index_metadata
  FOR SELECT
  USING (true);

-- Only admins can modify index metadata
CREATE POLICY "Admins can update index metadata"
  ON public.index_metadata
  FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Create index for fast searching
CREATE INDEX idx_headphone_models_brand ON public.headphone_models(brand_name);
CREATE INDEX idx_headphone_models_full_name ON public.headphone_models(full_name);
CREATE INDEX idx_headphone_models_type ON public.headphone_models(type);