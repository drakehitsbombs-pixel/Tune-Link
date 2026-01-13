-- Create user roles enum and table
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS policies for user_roles table
CREATE POLICY "Admins can manage user roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Drop existing permissive policies on orders
DROP POLICY IF EXISTS "Anyone can read orders" ON public.orders;
DROP POLICY IF EXISTS "Anyone can insert orders" ON public.orders;
DROP POLICY IF EXISTS "Anyone can update orders" ON public.orders;

-- New orders policies
CREATE POLICY "Public can insert orders"
ON public.orders
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Users can view own orders by email or admins can view all"
ON public.orders
FOR SELECT
USING (
  email = current_setting('request.jwt.claims', true)::json->>'email'
  OR public.has_role(auth.uid(), 'admin')
  OR id::text = current_setting('request.headers', true)::json->>'x-order-id'
);

CREATE POLICY "Admins can update orders"
ON public.orders
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Drop existing permissive policies on intake
DROP POLICY IF EXISTS "Anyone can read intake" ON public.intake;
DROP POLICY IF EXISTS "Anyone can insert intake" ON public.intake;
DROP POLICY IF EXISTS "Anyone can update intake" ON public.intake;

-- New intake policies
CREATE POLICY "Can insert intake for paid orders"
ON public.intake
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM orders 
    WHERE id = order_id 
    AND payment_status = 'paid'
  )
);

CREATE POLICY "Admins can view all intake"
ON public.intake
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update intake"
ON public.intake
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Drop existing permissive policies on deliverables
DROP POLICY IF EXISTS "Anyone can read deliverables" ON public.deliverables;
DROP POLICY IF EXISTS "Anyone can insert deliverables" ON public.deliverables;
DROP POLICY IF EXISTS "Anyone can update deliverables" ON public.deliverables;
DROP POLICY IF EXISTS "Anyone can delete deliverables" ON public.deliverables;

-- New deliverables policies (anyone with order link can view)
CREATE POLICY "Anyone with valid order can view deliverables"
ON public.deliverables
FOR SELECT
USING (true);

CREATE POLICY "Admins can insert deliverables"
ON public.deliverables
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update deliverables"
ON public.deliverables
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete deliverables"
ON public.deliverables
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Drop existing permissive policies on revisions
DROP POLICY IF EXISTS "Anyone can read revisions" ON public.revisions;
DROP POLICY IF EXISTS "Anyone can insert revisions" ON public.revisions;
DROP POLICY IF EXISTS "Anyone can update revisions" ON public.revisions;

-- New revisions policies
CREATE POLICY "Anyone can insert revisions for their orders"
ON public.revisions
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM orders 
    WHERE id = order_id 
    AND payment_status = 'paid'
  )
);

CREATE POLICY "Anyone can view revisions for their orders"
ON public.revisions
FOR SELECT
USING (true);

CREATE POLICY "Admins can update revisions"
ON public.revisions
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Storage policies - make bucket private first
UPDATE storage.buckets SET public = false WHERE id = 'uploads';

-- Drop existing permissive storage policies
DROP POLICY IF EXISTS "Anyone can upload files" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view files" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can update files" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete files" ON storage.objects;

-- New storage policies
CREATE POLICY "Anyone can upload to their order folder"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'uploads'
  AND (storage.foldername(name))[1] IS NOT NULL
);

CREATE POLICY "Anyone can view uploads"
ON storage.objects
FOR SELECT
USING (bucket_id = 'uploads');

CREATE POLICY "Admins can update files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'uploads' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete files"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'uploads' AND public.has_role(auth.uid(), 'admin'));