/**
 * DATABASE SCHEMA FOR AL-MUNTAHHA CMS + LMS
 * Production-grade relational database design
 * 
 * This is a complete reference document showing all tables, 
 * relationships, and constraints for the system.
 */

-- ============================================================================
-- AUTHENTICATION & AUTHORIZATION
-- ============================================================================

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(500),
  bio TEXT,
  is_active BOOLEAN DEFAULT true,
  last_login_at TIMESTAMP,
  email_verified_at TIMESTAMP,
  phone VARCHAR(20),
  date_of_birth DATE,
  country VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_users_deleted_at ON users(deleted_at);

-- Sessions table for server-side session management
CREATE TABLE sessions (
  id VARCHAR(128) PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ip_address VARCHAR(45),
  user_agent TEXT,
  payload TEXT NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);

-- Roles for RBAC
CREATE TABLE roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  color VARCHAR(20),
  display_order INTEGER,
  is_system BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO roles (name, description, is_system, display_order) VALUES
  ('Super Admin', 'Full system access', true, 1),
  ('Admin', 'Administrative access', true, 2),
  ('Instructor', 'Course creation and management', true, 3),
  ('Content Editor', 'CMS content management', true, 4),
  ('Student', 'Course learning and participation', true, 5);

-- Permission definitions
CREATE TABLE permissions (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  category VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Bridge table: roles ↔ permissions
CREATE TABLE role_permissions (
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE INDEX idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX idx_role_permissions_permission_id ON role_permissions(permission_id);

-- User ↔ Roles assignment
CREATE TABLE user_roles (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by INTEGER REFERENCES users(id),
  assigned_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);

CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX idx_user_roles_role_id ON user_roles(role_id);

-- ============================================================================
-- AUDIT LOGGING
-- ============================================================================

CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(100) NOT NULL,
  entity_id INTEGER,
  changes JSONB,
  ip_address VARCHAR(45),
  user_agent TEXT,
  timestamp TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);

-- ============================================================================
-- CMS (CONTENT MANAGEMENT SYSTEM)
-- ============================================================================

-- Pages (Home, About, Services, etc.)
CREATE TABLE cms_pages (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  meta_description VARCHAR(160),
  meta_keywords VARCHAR(255),
  seo_title VARCHAR(60),
  featured_image_url VARCHAR(500),
  featured_image_cloudinary_id VARCHAR(255),
  status VARCHAR(20) DEFAULT 'draft',
  view_count INTEGER DEFAULT 0,
  created_by INTEGER NOT NULL REFERENCES users(id),
  published_by INTEGER REFERENCES users(id),
  published_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP
);

CREATE INDEX idx_cms_pages_slug ON cms_pages(slug);
CREATE INDEX idx_cms_pages_status ON cms_pages(status);
CREATE INDEX idx_cms_pages_created_by ON cms_pages(created_by);

-- Page sections (hero, content blocks, testimonials, etc.)
CREATE TABLE cms_sections (
  id SERIAL PRIMARY KEY,
  page_id INTEGER NOT NULL REFERENCES cms_pages(id) ON DELETE CASCADE,
  section_type VARCHAR(50) NOT NULL,
  position INTEGER NOT NULL,
  content JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_cms_sections_page_id ON cms_sections(page_id);

-- Media library (images, videos, documents)
CREATE TABLE cms_media (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  file_type VARCHAR(50),
  file_size INTEGER,
  original_filename VARCHAR(255),
  cloudinary_public_id VARCHAR(255),
  cloudinary_version VARCHAR(50),
  cloudinary_format VARCHAR(10),
  url VARCHAR(500) NOT NULL,
  thumbnail_url VARCHAR(500),
  blur_hash VARCHAR(50),
  width INTEGER,
  height INTEGER,
  duration_seconds DECIMAL(10,2),
  uploaded_by INTEGER NOT NULL REFERENCES users(id),
  is_public BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP
);

CREATE INDEX idx_cms_media_uploaded_by ON cms_media(uploaded_by);
CREATE INDEX idx_cms_media_cloudinary_public_id ON cms_media(cloudinary_public_id);

-- Navigation menus
CREATE TABLE navigation_menus (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  location VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE navigation_items (
  id SERIAL PRIMARY KEY,
  menu_id INTEGER NOT NULL REFERENCES navigation_menus(id) ON DELETE CASCADE,
  parent_id INTEGER REFERENCES navigation_items(id) ON DELETE CASCADE,
  label VARCHAR(255) NOT NULL,
  url VARCHAR(500),
  page_id INTEGER REFERENCES cms_pages(id),
  position INTEGER,
  is_visible BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_navigation_items_menu_id ON navigation_items(menu_id);
CREATE INDEX idx_navigation_items_parent_id ON navigation_items(parent_id);

-- Translations for multi-language support
CREATE TABLE translations (
  id SERIAL PRIMARY KEY,
  entity_type VARCHAR(50) NOT NULL,
  entity_id INTEGER NOT NULL,
  language_code VARCHAR(10) NOT NULL,
  field_name VARCHAR(100) NOT NULL,
  translated_value TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(entity_type, entity_id, language_code, field_name)
);

CREATE INDEX idx_translations_entity ON translations(entity_type, entity_id);
CREATE INDEX idx_translations_language ON translations(language_code);

-- Page revisions (version history)
CREATE TABLE page_revisions (
  id SERIAL PRIMARY KEY,
  page_id INTEGER NOT NULL REFERENCES cms_pages(id) ON DELETE CASCADE,
  title VARCHAR(255),
  slug VARCHAR(255),
  content JSONB,
  meta_data JSONB,
  created_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_page_revisions_page_id ON page_revisions(page_id);

-- ============================================================================
-- LMS (LEARNING MANAGEMENT SYSTEM) - CORE
-- ============================================================================

-- Course categories
CREATE TABLE course_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  icon_url VARCHAR(500),
  color VARCHAR(20),
  position INTEGER,
  is_featured BOOLEAN DEFAULT false,
  parent_id INTEGER REFERENCES course_categories(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_course_categories_slug ON course_categories(slug);
CREATE INDEX idx_course_categories_parent_id ON course_categories(parent_id);

-- Courses
CREATE TABLE courses (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  overview TEXT,
  learning_objectives JSONB,
  requirements JSONB,
  thumbnail_url VARCHAR(500),
  thumbnail_cloudinary_id VARCHAR(255),
  banner_url VARCHAR(500),
  banner_cloudinary_id VARCHAR(255),
  category_id INTEGER NOT NULL REFERENCES course_categories(id),
  instructor_id INTEGER NOT NULL REFERENCES users(id),
  level VARCHAR(20),
  duration_hours DECIMAL(10,2),
  price DECIMAL(10,2),
  currency VARCHAR(3),
  max_students INTEGER,
  status VARCHAR(20) DEFAULT 'draft',
  is_featured BOOLEAN DEFAULT false,
  language VARCHAR(10),
  enrollment_count INTEGER DEFAULT 0,
  rating DECIMAL(3,2),
  rating_count INTEGER DEFAULT 0,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  published_at TIMESTAMP,
  deleted_at TIMESTAMP
);

CREATE INDEX idx_courses_slug ON courses(slug);
CREATE INDEX idx_courses_instructor_id ON courses(instructor_id);
CREATE INDEX idx_courses_category_id ON courses(category_id);
CREATE INDEX idx_courses_status ON courses(status);
CREATE INDEX idx_courses_is_featured ON courses(is_featured);

-- Course modules (sections within a course)
CREATE TABLE course_modules (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  position INTEGER NOT NULL,
  is_locked BOOLEAN DEFAULT false,
  lock_after_module_id INTEGER REFERENCES course_modules(id),
  duration_minutes INTEGER,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_course_modules_course_id ON course_modules(course_id);

-- Lessons (individual learning units)
CREATE TABLE lessons (
  id SERIAL PRIMARY KEY,
  module_id INTEGER NOT NULL REFERENCES course_modules(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  description TEXT,
  content TEXT,
  position INTEGER NOT NULL,
  duration_minutes INTEGER,
  is_free BOOLEAN DEFAULT false,
  has_quiz BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP,
  UNIQUE(module_id, slug)
);

CREATE INDEX idx_lessons_module_id ON lessons(module_id);

-- ============================================================================
-- LMS - MEDIA & CONTENT
-- ============================================================================

-- Lesson media (videos, images, documents, embeds)
CREATE TABLE lesson_media (
  id SERIAL PRIMARY KEY,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  media_type VARCHAR(50) NOT NULL,
  position INTEGER,
  
  -- External media (YouTube, Vimeo, etc.)
  external_url VARCHAR(500),
  external_provider VARCHAR(50),
  external_thumbnail VARCHAR(500),
  
  -- Cloudinary media
  cloudinary_public_id VARCHAR(255),
  cloudinary_version VARCHAR(50),
  cloudinary_format VARCHAR(10),
  
  -- Metadata
  title VARCHAR(255),
  description TEXT,
  duration_seconds DECIMAL(10,2),
  width INTEGER,
  height INTEGER,
  file_size INTEGER,
  
  -- Display options
  aspect_ratio VARCHAR(20),
  autoplay BOOLEAN DEFAULT false,
  show_controls BOOLEAN DEFAULT true,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_lesson_media_lesson_id ON lesson_media(lesson_id);

-- Attachments (PDFs, documents)
CREATE TABLE lesson_attachments (
  id SERIAL PRIMARY KEY,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  file_url VARCHAR(500) NOT NULL,
  cloudinary_public_id VARCHAR(255),
  file_type VARCHAR(50),
  file_size INTEGER,
  position INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_lesson_attachments_lesson_id ON lesson_attachments(lesson_id);

-- ============================================================================
-- LMS - ENROLLMENT & PROGRESS
-- ============================================================================

-- Course enrollments
CREATE TABLE enrollments (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enrollment_status VARCHAR(20) DEFAULT 'active',
  progress_percentage DECIMAL(5,2) DEFAULT 0,
  completed_at TIMESTAMP,
  certificate_id INTEGER,
  enrolled_at TIMESTAMP DEFAULT NOW(),
  started_at TIMESTAMP,
  last_accessed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(course_id, user_id)
);

CREATE INDEX idx_enrollments_course_id ON enrollments(course_id);
CREATE INDEX idx_enrollments_user_id ON enrollments(user_id);
CREATE INDEX idx_enrollments_status ON enrollments(enrollment_status);

-- Lesson progress tracking
CREATE TABLE lesson_progress (
  id SERIAL PRIMARY KEY,
  enrollment_id INTEGER NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  is_completed BOOLEAN DEFAULT false,
  is_bookmarked BOOLEAN DEFAULT false,
  watch_duration_seconds DECIMAL(10,2) DEFAULT 0,
  total_duration_seconds DECIMAL(10,2),
  watch_percentage DECIMAL(5,2) DEFAULT 0,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(enrollment_id, lesson_id)
);

CREATE INDEX idx_lesson_progress_enrollment_id ON lesson_progress(enrollment_id);
CREATE INDEX idx_lesson_progress_lesson_id ON lesson_progress(lesson_id);

-- ============================================================================
-- LMS - ASSESSMENTS (QUIZZES)
-- ============================================================================

CREATE TABLE quizzes (
  id SERIAL PRIMARY KEY,
  lesson_id INTEGER REFERENCES lessons(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  pass_score DECIMAL(5,2) DEFAULT 70,
  time_limit_minutes INTEGER,
  show_answers BOOLEAN DEFAULT false,
  randomize_questions BOOLEAN DEFAULT false,
  allow_review BOOLEAN DEFAULT true,
  max_attempts INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_quizzes_lesson_id ON quizzes(lesson_id);
CREATE INDEX idx_quizzes_course_id ON quizzes(course_id);

-- Quiz questions
CREATE TABLE quiz_questions (
  id SERIAL PRIMARY KEY,
  quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  question_type VARCHAR(50),
  question_text TEXT NOT NULL,
  position INTEGER,
  points DECIMAL(10,2) DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_quiz_questions_quiz_id ON quiz_questions(quiz_id);

-- Quiz question options (for multiple choice)
CREATE TABLE quiz_question_options (
  id SERIAL PRIMARY KEY,
  question_id INTEGER NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  option_text TEXT NOT NULL,
  is_correct BOOLEAN DEFAULT false,
  position INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_quiz_question_options_question_id ON quiz_question_options(question_id);

-- Quiz attempts (student responses)
CREATE TABLE quiz_attempts (
  id SERIAL PRIMARY KEY,
  quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  enrollment_id INTEGER NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  score DECIMAL(5,2),
  percentage DECIMAL(5,2),
  passed BOOLEAN,
  time_spent_seconds INTEGER,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_quiz_attempts_quiz_id ON quiz_attempts(quiz_id);
CREATE INDEX idx_quiz_attempts_enrollment_id ON quiz_attempts(enrollment_id);

-- Student quiz responses
CREATE TABLE quiz_responses (
  id SERIAL PRIMARY KEY,
  attempt_id INTEGER NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  answer_text TEXT,
  selected_option_id INTEGER REFERENCES quiz_question_options(id),
  is_correct BOOLEAN,
  points_awarded DECIMAL(10,2),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_quiz_responses_attempt_id ON quiz_responses(attempt_id);

-- ============================================================================
-- LMS - ASSIGNMENTS
-- ============================================================================

CREATE TABLE assignments (
  id SERIAL PRIMARY KEY,
  lesson_id INTEGER REFERENCES lessons(id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  instructions TEXT,
  due_at TIMESTAMP,
  max_score DECIMAL(10,2) DEFAULT 100,
  allow_late_submission BOOLEAN DEFAULT true,
  grace_period_hours INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_assignments_course_id ON assignments(course_id);
CREATE INDEX idx_assignments_lesson_id ON assignments(lesson_id);

-- Assignment submissions
CREATE TABLE assignment_submissions (
  id SERIAL PRIMARY KEY,
  assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  enrollment_id INTEGER NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  submission_text TEXT,
  submission_files JSONB,
  submitted_at TIMESTAMP,
  score DECIMAL(10,2),
  feedback TEXT,
  graded_by INTEGER REFERENCES users(id),
  graded_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(assignment_id, enrollment_id)
);

CREATE INDEX idx_assignment_submissions_assignment_id ON assignment_submissions(assignment_id);
CREATE INDEX idx_assignment_submissions_enrollment_id ON assignment_submissions(enrollment_id);

-- ============================================================================
-- LMS - CERTIFICATES
-- ============================================================================

CREATE TABLE certificates (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  enrollment_id INTEGER NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  certificate_code VARCHAR(50) UNIQUE NOT NULL,
  issued_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP,
  verifiable BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_certificates_course_id ON certificates(course_id);
CREATE INDEX idx_certificates_enrollment_id ON certificates(enrollment_id);
CREATE INDEX idx_certificates_certificate_code ON certificates(certificate_code);

-- ============================================================================
-- SETTINGS & CONFIGURATION
-- ============================================================================

CREATE TABLE settings (
  id SERIAL PRIMARY KEY,
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value TEXT,
  setting_type VARCHAR(50),
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_settings_key ON settings(setting_key);

-- ============================================================================
-- INDEXES FOR COMMON QUERIES
-- ============================================================================

-- Performance indexes for frequent queries
CREATE INDEX idx_enrollments_user_course ON enrollments(user_id, course_id);
CREATE INDEX idx_lesson_progress_user_course ON lesson_progress USING (
  (SELECT user_id FROM enrollments WHERE enrollments.id = enrollment_id),
  (SELECT course_id FROM course_modules cm 
    INNER JOIN lessons l ON cm.id = l.module_id 
    WHERE l.id = lesson_id)
);

-- ============================================================================
-- CONSTRAINTS & TRIGGERS (Comments)
-- ============================================================================

/* 
IMPORTANT NOTES:

1. SOFT DELETES:
   - deleted_at column used for soft deletes
   - Always include WHERE deleted_at IS NULL in queries
   - Never hard-delete user data

2. SESSION MANAGEMENT:
   - Sessions stored server-side in sessions table
   - HTTP-only cookies with session ID
   - Expires_at for automatic cleanup
   - Multiple sessions per user allowed

3. AUDIT LOGGING:
   - All CUD operations should log to audit_logs
   - Track user ID, IP, user agent
   - Store changes as JSONB for versioning

4. MULTI-LANGUAGE:
   - translations table for i18n
   - English as default language
   - Support for Arabic, French, etc.

5. MEDIA HANDLING:
   - External URLs stored as-is (YouTube, Vimeo, etc.)
   - Cloudinary media requires public_id + version for cache busting
   - Blur hash for lazy loading placeholders
   - Duration tracked for videos

6. PERFORMANCE:
   - All foreign keys indexed
   - Composite indexes for common JOINs
   - Pagination recommended for all listing queries
   - Consider materialized views for analytics

7. SECURITY:
   - All passwords hashed with bcrypt
   - Sessions have expiry
   - CSRF tokens required for state-changing operations
   - Input validation on all endpoints
   - Rate limiting recommended
*/
