-- Create tune_likes table for like functionality
CREATE TABLE public.tune_likes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tune_id UUID NOT NULL REFERENCES public.tunes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(tune_id, user_id)
);

-- Create tune_saves table for bookmark/save functionality
CREATE TABLE public.tune_saves (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tune_id UUID NOT NULL REFERENCES public.tunes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(tune_id, user_id)
);

-- Create indexes
CREATE INDEX idx_tune_likes_tune_id ON public.tune_likes(tune_id);
CREATE INDEX idx_tune_likes_user_id ON public.tune_likes(user_id);
CREATE INDEX idx_tune_saves_tune_id ON public.tune_saves(tune_id);
CREATE INDEX idx_tune_saves_user_id ON public.tune_saves(user_id);

-- Enable RLS
ALTER TABLE public.tune_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tune_saves ENABLE ROW LEVEL SECURITY;

-- RLS Policies for tune_likes
CREATE POLICY "Likes are viewable by everyone"
ON public.tune_likes
FOR SELECT
USING (true);

CREATE POLICY "Users can like tunes"
ON public.tune_likes
FOR INSERT
WITH CHECK (
  user_id = (SELECT id FROM public.profiles WHERE profiles.user_id = auth.uid())
);

CREATE POLICY "Users can unlike their own likes"
ON public.tune_likes
FOR DELETE
USING (
  user_id = (SELECT id FROM public.profiles WHERE profiles.user_id = auth.uid())
);

-- RLS Policies for tune_saves
CREATE POLICY "Users can view their own saves"
ON public.tune_saves
FOR SELECT
USING (
  user_id = (SELECT id FROM public.profiles WHERE profiles.user_id = auth.uid())
);

CREATE POLICY "Users can save tunes"
ON public.tune_saves
FOR INSERT
WITH CHECK (
  user_id = (SELECT id FROM public.profiles WHERE profiles.user_id = auth.uid())
);

CREATE POLICY "Users can unsave their own saves"
ON public.tune_saves
FOR DELETE
USING (
  user_id = (SELECT id FROM public.profiles WHERE profiles.user_id = auth.uid())
);