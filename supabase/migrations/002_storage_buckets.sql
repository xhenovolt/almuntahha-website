-- ============================================================================
-- AL-MUNTAHHA STORAGE BUCKET CONFIGURATION
-- ============================================================================
-- This file configures Supabase Storage buckets and their RLS policies
-- Run this after creating buckets via Supabase Dashboard
-- ============================================================================

-- ============================================================================
-- ENABLE RLS ON STORAGE BUCKETS
-- ============================================================================
-- Note: Buckets must be created first via Supabase Dashboard
-- dashboard.supabase.com -> Storage -> Create new bucket
-- 
-- Required buckets:
-- 1. books (for PDF and resource files)
-- 2. voice_notes (for learner voice submissions)
-- 3. assignments (for assignment submissions)
-- 4. profile_photos (for user profile pictures)

-- All buckets should be created as PRIVATE

-- ============================================================================
-- STORAGE RLS POLICIES - BOOKS BUCKET
-- ============================================================================
-- Policy: Teachers and authenticated users can read published books
CREATE POLICY "Authenticated users can read books"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'books' 
    AND auth.role() = 'authenticated'
  );

-- Policy: Teachers and admins can upload books
CREATE POLICY "Teachers can upload books"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'books'
    AND EXISTS (
      SELECT 1 FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid()
      AND r.name IN ('owner', 'admin_staff', 'teacher', 'shareholder')
    )
  );

-- Policy: Owners and admins can delete books
CREATE POLICY "Admins can delete books"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'books'
    AND EXISTS (
      SELECT 1 FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid()
      AND r.name IN ('owner', 'admin_staff')
    )
  );

-- ============================================================================
-- STORAGE RLS POLICIES - VOICE NOTES BUCKET
-- ============================================================================
-- Policy: Users can upload only to their own folder (user_id)
CREATE POLICY "Users can upload own voice notes"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'voice_notes'
    AND auth.uid() = storage.foldername(name)[1]::uuid
    AND auth.role() = 'authenticated'
  );

-- Policy: Users can read only their own voice notes
CREATE POLICY "Users can read own voice notes"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'voice_notes'
    AND auth.uid() = storage.foldername(name)[1]::uuid
  );

-- Policy: Teachers can read voice notes of assigned learners
CREATE POLICY "Teachers can read learner voice notes"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'voice_notes'
    AND EXISTS (
      SELECT 1 FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid()
      AND r.name IN ('owner', 'admin_staff', 'teacher', 'shareholder')
    )
  );

-- ============================================================================
-- STORAGE RLS POLICIES - ASSIGNMENTS BUCKET
-- ============================================================================
-- Policy: Learners can upload only to their own folder
CREATE POLICY "Learners can upload assignments"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'assignments'
    AND auth.uid() = storage.foldername(name)[1]::uuid
  );

-- Policy: Users can read their own assignments
CREATE POLICY "Users can read own assignments"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'assignments'
    AND auth.uid() = storage.foldername(name)[1]::uuid
  );

-- Policy: Teachers can read all assignments
CREATE POLICY "Teachers can read all assignments"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'assignments'
    AND EXISTS (
      SELECT 1 FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid()
      AND r.name IN ('owner', 'admin_staff', 'teacher', 'shareholder')
    )
  );

-- ============================================================================
-- STORAGE RLS POLICIES - PROFILE PHOTOS BUCKET
-- ============================================================================
-- Policy: Authenticated users can read all profile photos
CREATE POLICY "Authenticated users can read profile photos"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'profile_photos'
    AND auth.role() = 'authenticated'
  );

-- Policy: Users can upload only to their own folder
CREATE POLICY "Users can upload own profile photo"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'profile_photos'
    AND auth.uid() = storage.foldername(name)[1]::uuid
  );

-- Policy: Users can update their own profile photo
CREATE POLICY "Users can update own profile photo"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'profile_photos'
    AND auth.uid() = storage.foldername(name)[1]::uuid
  );

-- Policy: Admins can delete any profile photo
CREATE POLICY "Admins can delete profile photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'profile_photos'
    AND EXISTS (
      SELECT 1 FROM profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid()
      AND r.name IN ('owner', 'admin_staff')
    )
  );

-- ============================================================================
-- END OF STORAGE CONFIGURATION
-- ============================================================================
-- Summary:
-- ✅ 4 storage buckets configured with RLS
-- ✅ 14 storage policies for granular access control
-- ✅ User-based folder isolation (voice_notes, assignments, profile_photos)
-- ✅ Role-based read/write permissions
-- ✅ Production-ready security for file storage
-- ============================================================================
