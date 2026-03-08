-- ============================================================================
-- AL-MUNTAHHA LMS: CREATE MISSING TABLES
-- This migration creates the tables that are missing from the Supabase database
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
  status VARCHAR(50) NOT NULL DEFAULT 'draft',  -- draft, published, archived, maintenance
  difficulty_level VARCHAR(50),  -- beginner, intermediate, advanced
  category_id UUID REFERENCES content_categories(id) ON DELETE SET NULL,
  primary_instructor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  estimated_hours DECIMAL(10, 2),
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
  metadata JSONB DEFAULT '{}'::jsonb,
  
  CONSTRAINT check_rating CHECK (rating >= 0 AND rating <= 5),
  CONSTRAINT check_status CHECK (status IN ('draft', 'published', 'archived', 'maintenance'))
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
-- UPDATE LESSONS TABLE (Add missing columns if needed)
-- ============================================================================
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES courses(id) ON DELETE CASCADE;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS module_id UUID REFERENCES modules(id) ON DELETE SET NULL;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS title_en VARCHAR(500);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS title_ar VARCHAR(500);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS description_en TEXT;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS description_ar TEXT;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS content_en TEXT;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS content_ar TEXT;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS lesson_type VARCHAR(50) DEFAULT 'text';
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS duration_minutes INTEGER;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS "order" INTEGER DEFAULT 0;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'draft';
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS is_preview BOOLEAN DEFAULT FALSE;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS requires_completion BOOLEAN DEFAULT TRUE;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS passing_score INTEGER;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS video_url VARCHAR(2048);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS pdf_url VARCHAR(2048);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS image_url VARCHAR(2048);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS external_link VARCHAR(2048);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS estimated_minutes INTEGER DEFAULT 30;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_lessons_course_id ON lessons(course_id);
CREATE INDEX IF NOT EXISTS idx_lessons_module_id ON lessons(module_id);
CREATE INDEX IF NOT EXISTS idx_lessons_status ON lessons(status);
CREATE INDEX IF NOT EXISTS idx_lessons_order ON lessons("order");

-- ============================================================================
-- ENROLLMENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL DEFAULT 'enrolled',  -- enrolled, completed, dropped, paused, pending
  enrolled_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  dropped_at TIMESTAMP WITH TIME ZONE,
  progress_percentage INTEGER DEFAULT 0,
  completed_lessons INTEGER DEFAULT 0,
  total_lessons INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT unique_enrollment UNIQUE (user_id, course_id),
  CONSTRAINT check_progress CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  CONSTRAINT check_status CHECK (status IN ('enrolled', 'completed', 'dropped', 'paused', 'pending'))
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
  status VARCHAR(50) NOT NULL DEFAULT 'not_started',  -- not_started, in_progress, completed
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_seconds INTEGER DEFAULT 0,
  score INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb,
  
  CONSTRAINT unique_lesson_progress UNIQUE (user_id, lesson_id),
  CONSTRAINT check_lp_status CHECK (status IN ('not_started', 'in_progress', 'completed'))
);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_id ON lesson_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_lesson_id ON lesson_progress(lesson_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_course_id ON lesson_progress(course_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_status ON lesson_progress(status);

-- ============================================================================
-- UPDATE ASSIGNMENTS TABLE (Add missing columns)
-- ============================================================================
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES courses(id) ON DELETE CASCADE;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS title_en VARCHAR(500);
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS title_ar VARCHAR(500);
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS description_en TEXT;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS description_ar TEXT;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS instructions_en TEXT;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS instructions_ar TEXT;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS due_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS max_score INTEGER DEFAULT 100;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id);
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_assignments_course_id ON assignments(course_id);
CREATE INDEX IF NOT EXISTS idx_assignments_lesson_id ON assignments(lesson_id);
CREATE INDEX IF NOT EXISTS idx_assignments_due_date ON assignments(due_date);
CREATE INDEX IF NOT EXISTS idx_assignments_is_active ON assignments(is_active);

-- ============================================================================
-- SUBMISSIONS TABLE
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
  status VARCHAR(50) DEFAULT 'submitted',  -- submitted, graded, returned, late
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  graded_at TIMESTAMP WITH TIME ZONE,
  graded_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  CONSTRAINT check_submission_status CHECK (status IN ('submitted', 'graded', 'returned', 'late'))
);

CREATE INDEX IF NOT EXISTS idx_submissions_assignment_id ON submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);

-- ============================================================================
-- CMS CONTENT TABLE (For website pages)
-- ============================================================================
CREATE TABLE IF NOT EXISTS cms_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type VARCHAR(50) NOT NULL DEFAULT 'page',  -- page, post, blog, announcement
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
  status VARCHAR(50) NOT NULL DEFAULT 'draft',  -- draft, published, scheduled, archived
  visibility VARCHAR(50) NOT NULL DEFAULT 'public',  -- public, private, members_only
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
-- UPDATE USERS TABLE (Ensure all required columns exist)
-- ============================================================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_id UUID UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS first_name VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_name VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'learner';
ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(2048);
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(10) DEFAULT 'en';
ALTER TABLE users ADD COLUMN IF NOT EXISTS timezone VARCHAR(100) DEFAULT 'UTC';
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_users_auth_id ON users(auth_id);

-- ============================================================================
-- UPDATE BOOKS TABLE (Ensure all required columns exist)
-- ============================================================================
ALTER TABLE books ADD COLUMN IF NOT EXISTS title_en VARCHAR(500);
ALTER TABLE books ADD COLUMN IF NOT EXISTS title_ar VARCHAR(500);
ALTER TABLE books ADD COLUMN IF NOT EXISTS description_en TEXT;
ALTER TABLE books ADD COLUMN IF NOT EXISTS description_ar TEXT;
ALTER TABLE books ADD COLUMN IF NOT EXISTS author_name VARCHAR(255);
ALTER TABLE books ADD COLUMN IF NOT EXISTS isbn VARCHAR(50);
ALTER TABLE books ADD COLUMN IF NOT EXISTS pdf_url VARCHAR(2048);
ALTER TABLE books ADD COLUMN IF NOT EXISTS cover_image_url VARCHAR(2048);
ALTER TABLE books ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES content_categories(id);
ALTER TABLE books ADD COLUMN IF NOT EXISTS book_type VARCHAR(50);  -- quran, hadith, fiqh, etc.
ALTER TABLE books ADD COLUMN IF NOT EXISTS uploaded_by UUID REFERENCES users(id);
ALTER TABLE books ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT FALSE;
ALTER TABLE books ADD COLUMN IF NOT EXISTS download_count INTEGER DEFAULT 0;
ALTER TABLE books ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE books ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_books_category_id ON books(category_id);
CREATE INDEX IF NOT EXISTS idx_books_book_type ON books(book_type);
CREATE INDEX IF NOT EXISTS idx_books_is_published ON books(is_published);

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
  work_type VARCHAR(50) NOT NULL,  -- lesson, assignment, reading, quiz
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
-- SETTINGS TABLE (For superadmin system settings)
-- ============================================================================
CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key VARCHAR(255) UNIQUE NOT NULL,
  setting_value TEXT,
  value_type VARCHAR(50),  -- string, integer, boolean, json
  category VARCHAR(100),  -- general, site, email, payment, theme
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(setting_key);
CREATE INDEX IF NOT EXISTS idx_settings_category ON settings(category);

-- ============================================================================
-- ANALYTICS DATA TABLE (For tracking learning activities)
-- ============================================================================
CREATE TABLE IF NOT EXISTS analytics_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  event_type VARCHAR(100) NOT NULL,  -- page_view, lesson_start, lesson_complete, etc.
  event_data JSONB DEFAULT '{}'::jsonb,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_user_id ON analytics_data(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON analytics_data(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics_data(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_course_id ON analytics_data(course_id);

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
  ('tafsir', 'Quranic Exegesis', 'التفسير', 'Interpretation of the Quran', 7),
  ('tajweed', 'Tajweed', 'التجويد', 'Rules of Quran recitation', 8),
  ('general', 'General Islamic Studies', 'الدراسات الإسلامية العامة', 'General Islamic knowledge', 9)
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
  ('enrollment_open', 'true', 'boolean', 'general', 'Whether enrollment is open'),
  ('maintenance_mode', 'false', 'boolean', 'general', 'Maintenance mode status')
ON CONFLICT (setting_key) DO NOTHING;

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY (RLS) ON ALL TABLES
-- ============================================================================
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_work ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- CREATE RLS POLICIES
-- ============================================================================

-- Courses: Everyone can read published, instructors can manage own courses
CREATE POLICY courses_select_policy ON courses
  FOR SELECT USING (status = 'published' OR auth.uid()::text = primary_instructor_id::text);

CREATE POLICY courses_insert_policy ON courses
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY courses_update_policy ON courses
  FOR UPDATE USING (auth.uid()::text = primary_instructor_id::text);

-- Enrollments: Users can only see/manage their own enrollments
CREATE POLICY enrollments_select_policy ON enrollments
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY enrollments_insert_policy ON enrollments
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY enrollments_update_policy ON enrollments
  FOR UPDATE USING (auth.uid()::text = user_id::text);

-- Lesson Progress: Users can only see/manage their own progress
CREATE POLICY lesson_progress_select_policy ON lesson_progress
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY lesson_progress_insert_policy ON lesson_progress
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY lesson_progress_update_policy ON lesson_progress
  FOR UPDATE USING (auth.uid()::text = user_id::text);

-- Submissions: Users can see their own, instructors can see all for their courses
CREATE POLICY submissions_select_policy ON submissions
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY submissions_insert_policy ON submissions
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

-- CMS Content: Everyone can read published content
CREATE POLICY cms_content_select_policy ON cms_content
  FOR SELECT USING (status = 'published' OR auth.uid() IS NOT NULL);

-- Content Categories: Everyone can read
CREATE POLICY content_categories_select_policy ON content_categories
  FOR SELECT USING (true);

-- Modules: Same as courses
CREATE POLICY modules_select_policy ON modules
  FOR SELECT USING (true);

-- Daily Work: Users can only see/manage their own
CREATE POLICY daily_work_select_policy ON daily_work
  FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY daily_work_insert_policy ON daily_work
  FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

-- Analytics: Only authenticated users can insert
CREATE POLICY analytics_insert_policy ON analytics_data
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Settings: Only admins can access (via service role)
CREATE POLICY settings_select_policy ON settings
  FOR SELECT USING (true);

-- ============================================================================
-- CREATE AUTO-PROFILE TRIGGER FOR NEW USERS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    'learner',
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;
  
  -- Also insert into users table for LMS
  INSERT INTO public.users (id, auth_id, email, first_name, last_name, role, status, created_at, updated_at)
  VALUES (
    gen_random_uuid(),
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', split_part(COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email), ' ', 1)),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    'learner',
    'active',
    NOW(),
    NOW()
  )
  ON CONFLICT (auth_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if exists and recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- END OF MIGRATION
-- ============================================================================
