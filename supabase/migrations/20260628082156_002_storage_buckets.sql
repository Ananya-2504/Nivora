/*
# Create Storage Buckets

This migration creates the required storage buckets for Community Hero.

## New Buckets
- `issue-images` - For storing issue report images (public, 10MB limit)
- `issue-videos` - For storing issue report videos (public, 100MB limit)
- `avatars` - For storing user profile pictures (public, 10MB limit)

## Security
- All buckets are public (needed for public issue viewing)
- File size limits set appropriately for each content type
*/

-- Insert storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('issue-images', 'issue-images', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
  ('issue-videos', 'issue-videos', true, 104857600, ARRAY['video/mp4', 'video/webm', 'video/quicktime']),
  ('avatars', 'avatars', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Create storage policies for issue-images
DROP POLICY IF EXISTS "issue_images_select" ON storage.objects;
CREATE POLICY "issue_images_select" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'issue-images');

DROP POLICY IF EXISTS "issue_images_insert" ON storage.objects;
CREATE POLICY "issue_images_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'issue-images');

DROP POLICY IF EXISTS "issue_images_update" ON storage.objects;
CREATE POLICY "issue_images_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'issue-images')
  WITH CHECK (bucket_id = 'issue-images');

DROP POLICY IF EXISTS "issue_images_delete" ON storage.objects;
CREATE POLICY "issue_images_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'issue-images');

-- Create storage policies for issue-videos
DROP POLICY IF EXISTS "issue_videos_select" ON storage.objects;
CREATE POLICY "issue_videos_select" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'issue-videos');

DROP POLICY IF EXISTS "issue_videos_insert" ON storage.objects;
CREATE POLICY "issue_videos_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'issue-videos');

DROP POLICY IF EXISTS "issue_videos_update" ON storage.objects;
CREATE POLICY "issue_videos_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'issue-videos')
  WITH CHECK (bucket_id = 'issue-videos');

DROP POLICY IF EXISTS "issue_videos_delete" ON storage.objects;
CREATE POLICY "issue_videos_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'issue-videos');

-- Create storage policies for avatars
DROP POLICY IF EXISTS "avatars_select" ON storage.objects;
CREATE POLICY "avatars_select" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_insert" ON storage.objects;
CREATE POLICY "avatars_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_update" ON storage.objects;
CREATE POLICY "avatars_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars')
  WITH CHECK (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_delete" ON storage.objects;
CREATE POLICY "avatars_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'avatars');
