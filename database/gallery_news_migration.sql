-- ─────────────────────────────────────────────────────────────
-- Run this entire file once in your Supabase SQL Editor.
-- ─────────────────────────────────────────────────────────────


-- ─────────────────────────────────────────────────────────────
-- 1. Gallery Images table
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS gallery_images (
  id               uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  institution_slug text        NOT NULL,               -- allied | college | montessori | uniglobal
  url              text        NOT NULL,
  caption          text,
  created_by       uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at       timestamptz DEFAULT now()
);

ALTER TABLE gallery_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "gallery_public_read"
  ON gallery_images FOR SELECT USING (true);

CREATE POLICY "gallery_auth_insert"
  ON gallery_images FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "gallery_auth_delete"
  ON gallery_images FOR DELETE
  USING (auth.uid() IS NOT NULL);


-- ─────────────────────────────────────────────────────────────
-- 2. News Articles table
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS news_articles (
  id           uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  title        text        NOT NULL,
  excerpt      text,
  body         text,
  image_url    text,
  category     text        DEFAULT 'Event',
  is_featured  boolean     DEFAULT false,
  published_at timestamptz DEFAULT now(),
  created_by   uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at   timestamptz DEFAULT now()
);

ALTER TABLE news_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "news_public_read"
  ON news_articles FOR SELECT USING (true);

CREATE POLICY "news_auth_insert"
  ON news_articles FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "news_auth_update"
  ON news_articles FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "news_auth_delete"
  ON news_articles FOR DELETE
  USING (auth.uid() IS NOT NULL);


-- ─────────────────────────────────────────────────────────────
-- 3. Storage bucket: gallery
--    Stores images uploaded from the Gallery dashboard.
-- ─────────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('gallery', 'gallery', true)
ON CONFLICT DO NOTHING;

CREATE POLICY "gallery_storage_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'gallery');

CREATE POLICY "gallery_storage_auth_upload"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'gallery' AND auth.uid() IS NOT NULL);

CREATE POLICY "gallery_storage_auth_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'gallery' AND auth.uid() IS NOT NULL);


-- ─────────────────────────────────────────────────────────────
-- 4. Storage bucket: news
--    Stores cover images uploaded from the News dashboard.
-- ─────────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('news', 'news', true)
ON CONFLICT DO NOTHING;

CREATE POLICY "news_storage_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'news');

CREATE POLICY "news_storage_auth_upload"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'news' AND auth.uid() IS NOT NULL);

CREATE POLICY "news_storage_auth_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'news' AND auth.uid() IS NOT NULL);
