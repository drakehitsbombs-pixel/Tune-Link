-- Add source column to headphone_models if not exists
ALTER TABLE public.headphone_models ADD COLUMN IF NOT EXISTS source text DEFAULT 'squiglink';

-- Create index for faster brand filtering
CREATE INDEX IF NOT EXISTS idx_headphone_models_brand ON public.headphone_models (brand_name);

-- Create index for full-text search on full_name
CREATE INDEX IF NOT EXISTS idx_headphone_models_fullname ON public.headphone_models USING gin (to_tsvector('english', full_name));