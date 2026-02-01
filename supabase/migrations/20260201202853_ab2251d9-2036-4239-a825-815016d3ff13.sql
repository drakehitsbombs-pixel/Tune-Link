-- Fix storage policy: Remove overly permissive SELECT policy
-- Using signed URLs instead (already implemented in AdminOrderDetail.tsx)
DROP POLICY IF EXISTS "Anyone can view uploads" ON storage.objects;

-- Create restrictive SELECT policy for storage - only admins and order owners
CREATE POLICY "Users can view own order files or admins can view all"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'uploads'
  AND (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR (storage.foldername(name))[1] IN (
      SELECT id::text FROM orders 
      WHERE email = (current_setting('request.jwt.claims', true)::json->>'email')
    )
  )
);

-- Fix orders table: Remove confusing duplicate SELECT policy
DROP POLICY IF EXISTS "Anyone can read orders by ID" ON public.orders;