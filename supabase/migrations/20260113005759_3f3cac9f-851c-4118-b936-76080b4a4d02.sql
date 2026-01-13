-- Create orders table
CREATE TABLE public.orders (
  id TEXT PRIMARY KEY DEFAULT 'EQ-' || UPPER(SUBSTRING(md5(random()::text) FROM 1 FOR 6)),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  package TEXT NOT NULL CHECK (package IN ('tuneup', 'fullsession')),
  addon_taste BOOLEAN NOT NULL DEFAULT false,
  price_paid INTEGER NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('paid', 'unpaid')),
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'in_progress', 'delivered')),
  turnaround_estimate TEXT DEFAULT '3-5 business days',
  intake_completed BOOLEAN NOT NULL DEFAULT false
);

-- Create intake table
CREATE TABLE public.intake (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  headphone_model TEXT,
  device_type TEXT,
  eq_app TEXT,
  dislikes TEXT[] DEFAULT '{}',
  goals TEXT[] DEFAULT '{}',
  treble_sensitive TEXT,
  volume_level TEXT,
  genres TEXT[] DEFAULT '{}',
  genre_notes TEXT,
  song1_url TEXT,
  song2_url TEXT,
  tips_type TEXT,
  notes TEXT,
  uploads TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create deliverables table
CREATE TABLE public.deliverables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  preset_file TEXT,
  screenshots TEXT[] DEFAULT '{}',
  tutorial_link TEXT,
  notes TEXT,
  delivered_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create revisions table
CREATE TABLE public.revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  requested_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  bass_feedback TEXT,
  treble_feedback TEXT,
  vocal_feedback TEXT,
  fatigue_feedback TEXT,
  track_notes TEXT,
  extra_notes TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved'))
);

-- Enable RLS on all tables (but allow public access for MVP - orders are accessed by ID)
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intake ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revisions ENABLE ROW LEVEL SECURITY;

-- Public read access for orders by ID (customers access their order via direct link)
CREATE POLICY "Anyone can read orders by ID" ON public.orders FOR SELECT USING (true);
CREATE POLICY "Anyone can insert orders" ON public.orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update orders" ON public.orders FOR UPDATE USING (true);

-- Public access for intake (tied to order)
CREATE POLICY "Anyone can read intake" ON public.intake FOR SELECT USING (true);
CREATE POLICY "Anyone can insert intake" ON public.intake FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update intake" ON public.intake FOR UPDATE USING (true);

-- Public access for deliverables
CREATE POLICY "Anyone can read deliverables" ON public.deliverables FOR SELECT USING (true);
CREATE POLICY "Anyone can insert deliverables" ON public.deliverables FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update deliverables" ON public.deliverables FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete deliverables" ON public.deliverables FOR DELETE USING (true);

-- Public access for revisions
CREATE POLICY "Anyone can read revisions" ON public.revisions FOR SELECT USING (true);
CREATE POLICY "Anyone can insert revisions" ON public.revisions FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update revisions" ON public.revisions FOR UPDATE USING (true);

-- Create storage bucket for file uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('uploads', 'uploads', true);

-- Storage policies
CREATE POLICY "Anyone can upload files" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'uploads');
CREATE POLICY "Anyone can view files" ON storage.objects FOR SELECT USING (bucket_id = 'uploads');
CREATE POLICY "Anyone can update files" ON storage.objects FOR UPDATE USING (bucket_id = 'uploads');
CREATE POLICY "Anyone can delete files" ON storage.objects FOR DELETE USING (bucket_id = 'uploads');

-- Enable realtime for orders (so dashboard updates live)
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.deliverables;
ALTER PUBLICATION supabase_realtime ADD TABLE public.revisions;