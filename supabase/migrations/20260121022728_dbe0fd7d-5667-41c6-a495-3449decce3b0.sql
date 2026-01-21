-- Create tunes table for user-saved EQ configurations
CREATE TABLE public.tunes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  
  -- Tune metadata
  title TEXT NOT NULL,
  description TEXT,
  
  -- Model info
  model_id TEXT, -- References local model data (e.g., "moondrop-aria")
  custom_model_name TEXT, -- For user-uploaded measurements
  
  -- EQ goals/tags
  goal_tags TEXT[] DEFAULT '{}',
  
  -- Target curve used (optional)
  target_id TEXT,
  
  -- Viewer state
  mode TEXT NOT NULL DEFAULT 'simple' CHECK (mode IN ('simple', 'pro')),
  smoothing INTEGER DEFAULT 5,
  channel TEXT DEFAULT 'avg',
  overlay_model_ids TEXT[] DEFAULT '{}',
  
  -- EQ filters (JSONB for flexibility)
  filters JSONB NOT NULL DEFAULT '[]',
  
  -- Visibility
  visibility TEXT NOT NULL DEFAULT 'unlisted' CHECK (visibility IN ('private', 'unlisted', 'public')),
  
  -- Fork tracking
  forked_from_tune_id UUID REFERENCES public.tunes(id) ON DELETE SET NULL,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for common queries
CREATE INDEX idx_tunes_owner_id ON public.tunes(owner_id);
CREATE INDEX idx_tunes_model_id ON public.tunes(model_id);
CREATE INDEX idx_tunes_visibility ON public.tunes(visibility);
CREATE INDEX idx_tunes_created_at ON public.tunes(created_at DESC);

-- Enable RLS
ALTER TABLE public.tunes ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Anyone can view public or unlisted tunes
CREATE POLICY "Public and unlisted tunes are viewable by everyone"
ON public.tunes
FOR SELECT
USING (visibility IN ('public', 'unlisted'));

-- Users can view their own private tunes
CREATE POLICY "Users can view their own private tunes"
ON public.tunes
FOR SELECT
USING (
  visibility = 'private' 
  AND owner_id = (SELECT id FROM public.profiles WHERE user_id = auth.uid())
);

-- Users can create their own tunes
CREATE POLICY "Users can create their own tunes"
ON public.tunes
FOR INSERT
WITH CHECK (
  owner_id = (SELECT id FROM public.profiles WHERE user_id = auth.uid())
);

-- Users can update their own tunes
CREATE POLICY "Users can update their own tunes"
ON public.tunes
FOR UPDATE
USING (
  owner_id = (SELECT id FROM public.profiles WHERE user_id = auth.uid())
);

-- Users can delete their own tunes
CREATE POLICY "Users can delete their own tunes"
ON public.tunes
FOR DELETE
USING (
  owner_id = (SELECT id FROM public.profiles WHERE user_id = auth.uid())
);

-- Create trigger for updated_at
CREATE TRIGGER update_tunes_updated_at
BEFORE UPDATE ON public.tunes
FOR EACH ROW
EXECUTE FUNCTION public.update_profiles_updated_at();