-- ============================================================================
-- AL-MUNTAHHA LMS: CREATE MISSING TABLES FOR SUPABASE
-- Run this in Supabase SQL Editor: https://app.supabase.com/project/[YOUR-PROJECT]/sql
-- ============================================================================

-- ============================================================================
-- CONTENT CATEGORIES (For courses and CMS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS content_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(255) UNIQUE NOT NULL,
  name_en VARCHAR(255) NOT NULL,
  name_ar VARCHAR(255),
  description_en TEXT,
  description_ar TEXT,
  icon_url VARCHAR(2048),
  color_hex VARCHAR(7),
  parent_id UUID REFERENCES content_categories(id) ON DELETE SET NULL,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_categories_slug ON content_categories(slug);
CREATE INDEX IF NOT EXISTS idx_content_categories_parent_id ON content_categories(parent_id);

-- ============================================================================
-- COURSES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(255) UNIQUE NOT NULL,
  title_en VARCHAR(500) NOT NULL,
  title_ar VARCHAR(500),
  description_en TEXT,
  description_ar TEXT,
  short_description_en VARCHAR(500),
  short_description_ar VARCHAR(500),
  featured_image_url VARCHAR(2048),
  cover_image_url VARCHAR(2048),
  status VARCHAR(50) NOT NULL DEFAULT 'draft',
  difficulty_level VARCHAR(50) DEFAULT 'beginner',
  category_id UUID REFERENCES content_categories(id) ON DELETE SET NULL,
  primary_instructor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  estimated_hours DECIMAL(10, 2) DEFAULT 10,
  language VARCHAR(10) DEFAULT 'multilingual',
  is_paid BOOLEAN DEFAULT FALSE,
  enrollment_limit INTEGER,
  current_enrollment_count INTEGER DEFAULT 0,
  rating DECIMAL(3, 2) DEFAULT 0.00,
  total_ratings INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  published_at TIMESTAMP WITH TIME ZONE,
  deleted_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_courses_slug ON courses(slug);
CREATE INDEX IF NOT EXISTS idx_courses_status ON courses(status);
CREATE INDEX IF NOT EXISTS idx_courses_category_id ON courses(category_id);
CREATE INDEX IF NOT EXISTS idx_courses_primary_instructor_id ON courses(primary_instructor_id);
CREATE INDEX IF NOT EXISTS idx_courses_is_paid ON courses(is_paid);
CREATE INDEX IF NOT EXISTS idx_courses_created_at ON courses(created_at);

-- ============================================================================
-- MODULES TABLE (Course sections/chapters)
-- ============================================================================
CREATE TABLE IF NOT EXISTS modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title_en VARCHAR(500) NOT NULL,
  title_ar VARCHAR(500),
  description_en TEXT,
  description_ar TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(50) DEFAULT 'draft',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_modules_course_id ON modules(course_id);
CREATE INDEX IF NOT EXISTS idx_modules_order_index ON modules(order_index);
CREATE INDEX IF NOT EXISTS idx_modules_status ON modules(status);

-- ============================================================================
-- ENROLLMENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL DEFAULT 'enrolled',
  enrolled_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  dropped_at TIMESTAMP WITH TIME ZONE,
  progress_percentage INTEGER DEFAULT 0,
  completed_lessons INTEGER DEFAULT 0,
  total_lessons INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT unique_enrollment UNIQUE (user_id, course_id)
);

CREATE INDEX IF NOT EXISTS idx_enrollments_user_id ON enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_status ON enrollments(status);

-- ============================================================================
-- LESSON PROGRESS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES enrollments(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL DEFAULT 'not_started',
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_seconds INTEGER DEFAULT 0,
  score INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb,
  
  CONSTRAINT unique_lesson_progress UNIQUE (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_id ON lesson_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_lesson_id ON lesson_progress(lesson_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_course_id ON lesson_progress(course_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_status ON lesson_progress(status);

-- ============================================================================
-- SUBMISSIONS TABLE (Assignment submissions)
-- ============================================================================
CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT,
  file_url VARCHAR(2048),
  file_name VARCHAR(500),
  file_type VARCHAR(100),
  score INTEGER,
  feedback TEXT,
  status VARCHAR(50) DEFAULT 'submitted',
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  graded_at TIMESTAMP WITH TIME ZONE,
  graded_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submissions_assignment_id ON submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);

-- ============================================================================
-- CMS CONTENT TABLE (For website pages)
-- ============================================================================
CREATE TABLE IF NOT EXISTS cms_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type VARCHAR(50) NOT NULL DEFAULT 'page',
  slug VARCHAR(255) NOT NULL,
  title_en VARCHAR(500) NOT NULL,
  title_ar VARCHAR(500),
  excerpt_en TEXT,
  excerpt_ar TEXT,
  content_en TEXT,
  content_ar TEXT,
  featured_image_url VARCHAR(2048),
  author_id UUID REFERENCES users(id) ON DELETE SET NULL,
  category_id UUID REFERENCES content_categories(id) ON DELETE SET NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'draft',
  visibility VARCHAR(50) NOT NULL DEFAULT 'public',
  published_at TIMESTAMP WITH TIME ZONE,
  seo_title_en VARCHAR(255),
  seo_title_ar VARCHAR(255),
  seo_description_en VARCHAR(500),
  seo_description_ar VARCHAR(500),
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}'::jsonb
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_cms_content_slug_type ON cms_content(slug, type) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_cms_content_type ON cms_content(type);
CREATE INDEX IF NOT EXISTS idx_cms_content_status ON cms_content(status);
CREATE INDEX IF NOT EXISTS idx_cms_content_visibility ON cms_content(visibility);
CREATE INDEX IF NOT EXISTS idx_cms_content_author_id ON cms_content(author_id);
CREATE INDEX IF NOT EXISTS idx_cms_content_published_at ON cms_content(published_at);

-- ============================================================================
-- SETTINGS TABLE (For superadmin system settings)
-- ============================================================================
CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key VARCHAR(255) UNIQUE NOT NULL,
  setting_value TEXT,
  value_type VARCHAR(50),
  category VARCHAR(100),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(setting_key);
CREATE INDEX IF NOT EXISTS idx_settings_category ON settings(category);

-- ============================================================================
-- DAILY WORK TABLE (For learners' daily assignments)
-- ============================================================================
CREATE TABLE IF NOT EXISTS daily_work (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  assignment_id UUID REFERENCES assignments(id) ON DELETE SET NULL,
  work_date DATE NOT NULL DEFAULT CURRENT_DATE,
  work_type VARCHAR(50) NOT NULL,
  title VARCHAR(500),
  description TEXT,
  is_completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_work_user_id ON daily_work(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_work_date ON daily_work(work_date);
CREATE INDEX IF NOT EXISTS idx_daily_work_is_completed ON daily_work(is_completed);

-- ============================================================================
-- ADD MISSING COLUMNS TO EXISTING TABLES
-- ============================================================================

-- Add course_id to lessons if missing
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES courses(id) ON DELETE CASCADE;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES modules(id) ON DELETE SET NULL;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS title_en VARCHAR(500);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS title_ar VARCHAR(500);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS description_en TEXT;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS content TEXT;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS lesson_type VARCHAR(50) DEFAULT 'text';
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS duration_minutes INTEGER;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS "order" INTEGER DEFAULT 0;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'draft';
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS video_url VARCHAR(2048);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS pdf_url VARCHAR(2048);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS image_url VARCHAR(2048);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS external_link VARCHAR(2048);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS estimated_minutes INTEGER DEFAULT 30;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add missing columns to assignments
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES courses(id) ON DELETE CASCADE;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS title_en VARCHAR(500);
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS title_ar VARCHAR(500);
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS description_en TEXT;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS instructions_en TEXT;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS due_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS max_score INTEGER DEFAULT 100;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id);
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add missing columns to users
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_id UUID UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS first_name VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_name VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'learner';
ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(2048);
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(10) DEFAULT 'en';
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

-- Add missing columns to books
ALTER TABLE books ADD COLUMN IF NOT EXISTS title_en VARCHAR(500);
ALTER TABLE books ADD COLUMN IF NOT EXISTS title_ar VARCHAR(500);
ALTER TABLE books ADD COLUMN IF NOT EXISTS description_en TEXT;
ALTER TABLE books ADD COLUMN IF NOT EXISTS description_ar TEXT;
ALTER TABLE books ADD COLUMN IF NOT EXISTS author_name VARCHAR(255);
ALTER TABLE books ADD COLUMN IF NOT EXISTS isbn VARCHAR(50);
ALTER TABLE books ADD COLUMN IF NOT EXISTS pdf_url VARCHAR(2048);
ALTER TABLE books ADD COLUMN IF NOT EXISTS cover_image_url VARCHAR(2048);
ALTER TABLE books ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES content_categories(id);
ALTER TABLE books ADD COLUMN IF NOT EXISTS book_type VARCHAR(50);
ALTER TABLE books ADD COLUMN IF NOT EXISTS uploaded_by UUID REFERENCES users(id);
ALTER TABLE books ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT FALSE;
ALTER TABLE books ADD COLUMN IF NOT EXISTS download_count INTEGER DEFAULT 0;

-- ============================================================================
-- INSERT DEFAULT CATEGORIES
-- ============================================================================
INSERT INTO content_categories (slug, name_en, name_ar, description_en, order_index)
VALUES 
  ('quran', 'Quran Studies', 'دراسات القرآن', 'Courses related to Quranic studies', 1),
  ('hadith', 'Hadith Sciences', 'علوم الحديث', 'Study of prophetic traditions', 2),
  ('fiqh', 'Islamic Jurisprudence', 'الفقه الإسلامي', 'Islamic law and jurisprudence', 3),
  ('aqidah', 'Islamic Creed', 'العقيدة الإسلامية', 'Islamic beliefs and theology', 4),
  ('arabic', 'Arabic Language', 'اللغة العربية', 'Arabic language courses', 5),
  ('seerah', 'Prophetic Biography', 'السيرة النبوية', 'Life of the Prophet (PBUH)', 6),
  ('tajweed', 'Tajweed', 'التجويد', 'Rules of Quran recitation', 7)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- INSERT DEFAULT SETTINGS
-- ============================================================================
INSERT INTO settings (setting_key, setting_value, value_type, category, description)
VALUES
  ('site_name', 'Al-Muntahha Islamic School', 'string', 'general', 'Name of the school'),
  ('site_description', 'Online Islamic Education Platform', 'string', 'general', 'Site description'),
  ('contact_email', 'admin@almuntahha.com', 'string', 'general', 'Contact email'),
  ('default_language', 'en', 'string', 'general', 'Default site language'),
  ('enrollment_open', 'true', 'boolean', 'general', 'Whether enrollment is open')
ON CONFLICT (setting_key) DO NOTHING;

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_work ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- CREATE RLS POLICIES (Permissive for MVP - refine for production)
-- ============================================================================

-- Allow public read of published courses
CREATE POLICY IF NOT EXISTS courses_select_public ON courses
  FOR SELECT USING (status = 'published' OR auth.uid() IS NOT NULL);

-- Allow authenticated users to create courses
CREATE POLICY IF NOT EXISTS courses_insert_auth ON courses
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Allow course owners to update
CREATE POLICY IF NOT EXISTS courses_update_owner ON courses
  FOR UPDATE USING (auth.uid()::text = primary_instructor_id::text OR auth.uid() IS NOT NULL);

-- Enrollments - users can see their own
CREATE POLICY IF NOT EXISTS enrollments_select_own ON enrollments
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY IF NOT EXISTS enrollments_insert_own ON enrollments
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

-- Lesson progress - users can see/update their own
CREATE POLICY IF NOT EXISTS lesson_progress_select_own ON lesson_progress
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY IF NOT EXISTS lesson_progress_insert_own ON lesson_progress
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY IF NOT EXISTS lesson_progress_update_own ON lesson_progress
  FOR UPDATE USING (auth.uid()::text = user_id::text);

-- Submissions - users can see/create their own
CREATE POLICY IF NOT EXISTS submissions_select_own ON submissions
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY IF NOT EXISTS submissions_insert_own ON submissions
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

-- CMS Content - public read for published
CREATE POLICY IF NOT EXISTS cms_content_select_published ON cms_content
  FOR SELECT USING (status = 'published' OR auth.uid() IS NOT NULL);

-- Content Categories - public read
CREATE POLICY IF NOT EXISTS content_categories_select_all ON content_categories
  FOR SELECT USING (true);

-- Modules - public read
CREATE POLICY IF NOT EXISTS modules_select_all ON modules
  FOR SELECT USING (true);

-- Daily Work - users see their own
CREATE POLICY IF NOT EXISTS daily_work_select_own ON daily_work
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY IF NOT EXISTS daily_work_insert_own ON daily_work
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

-- Settings - public read
CREATE POLICY IF NOT EXISTS settings_select_all ON settings
  FOR SELECT USING (true);

-- ============================================================================
-- END OF MIGRATION
-- ============================================================================
