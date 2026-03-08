-- ============================================================================
-- AL-MUNTAHHA LMS COMPLETE DATABASE SCHEMA (Supabase PostgreSQL)
-- Designed for 100-1000 simultaneous learners
-- ============================================================================
-- NOTE: Supabase transaction pooler does NOT support PREPARE statements.
-- All transactions must be brief and isolated.

-- ============================================================================
-- ENUMS
-- ============================================================================
CREATE TYPE user_role AS ENUM ('owner', 'teacher', 'learner', 'admin', 'parent');
CREATE TYPE content_type AS ENUM ('text', 'pdf', 'video', 'audio', 'image', 'document');
CREATE TYPE lesson_status AS ENUM ('not_started', 'in_progress', 'completed', 'submitted');
CREATE TYPE submission_type AS ENUM ('text', 'pdf', 'voice_note', 'video', 'document');
CREATE TYPE payment_status AS ENUM ('pending', 'active', 'inactive', 'expired', 'refunded');
CREATE TYPE book_type AS ENUM ('quran', 'hadith', 'fiqh', 'aqidah', 'seerah', 'arabic', 'other');

-- ============================================================================
-- ROLES & PERMISSIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS roles_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_name user_role NOT NULL UNIQUE,
  allowed_actions TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- USERS TABLE (Core identity)
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id UUID UNIQUE,  -- Supabase Auth UID reference
  email VARCHAR(255) UNIQUE NOT NULL,
  phone_number VARCHAR(20),
  password_hash VARCHAR(255),
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  role user_role NOT NULL DEFAULT 'learner',
  
  -- Profile Data
  profile_photo_url TEXT,
  bio TEXT,
  language_preference VARCHAR(10) DEFAULT 'en',  -- en, ar, etc.
  country VARCHAR(100),
  timezone VARCHAR(50),
  
  -- Account Status
  is_active BOOLEAN DEFAULT TRUE,
  is_verified BOOLEAN DEFAULT FALSE,
  verified_at TIMESTAMP WITH TIME ZONE,
  last_login_at TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT email_format CHECK (email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$')
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_active ON users(is_active);

-- ============================================================================
-- TEACHERS TABLE (Teacher-specific data) - CREATED BEFORE CLASSES
-- ============================================================================
CREATE TABLE IF NOT EXISTS teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  
  -- Professional Info
  subject_specialization VARCHAR(150),  -- e.g., 'Quran', 'Arabic', 'Islamic History'
  qualification VARCHAR(255),
  experience_years INT DEFAULT 0,
  bio TEXT,
  
  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  hire_date DATE DEFAULT CURRENT_DATE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_teachers_user_id ON teachers(user_id);
CREATE INDEX idx_teachers_is_active ON teachers(is_active);

-- ============================================================================
-- CLASSES TABLE - CREATED BEFORE LEARNERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  description TEXT,
  level VARCHAR(50) NOT NULL,  -- e.g., 'Level 1', 'Beginner', 'Intermediate'
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT,
  
  -- Class Organization
  max_students INT DEFAULT 30,
  current_student_count INT DEFAULT 0,
  
  -- Schedule
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE,
  schedule_json JSONB,  -- e.g., {"days": ["Monday", "Wednesday"], "time": "18:00-19:00"}
  
  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_classes_teacher_id ON classes(teacher_id);
CREATE INDEX idx_classes_is_active ON classes(is_active);
CREATE INDEX idx_classes_level ON classes(level);

-- ============================================================================
-- LEARNERS TABLE (Learner-specific data) - NOW CAN REFERENCE CLASSES
-- ============================================================================
CREATE TABLE IF NOT EXISTS learners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  
  -- Guardian Information
  guardian_name VARCHAR(150),
  guardian_email VARCHAR(255),
  guardian_phone_number VARCHAR(20),
  guardian_relationship VARCHAR(50),
  
  -- Educational Data
  date_of_birth DATE,
  age_group VARCHAR(50),  -- e.g., '5-8', '9-12', '13-16', '17+'
  admission_date DATE NOT NULL DEFAULT CURRENT_DATE,
  
  -- Academic Info
  primary_class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
  proficiency_level VARCHAR(50) DEFAULT 'beginner',  -- beginner, intermediate, advanced
  
  -- Status
  is_enrolled BOOLEAN DEFAULT TRUE,
  enrollment_end_date DATE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_learners_user_id ON learners(user_id);
CREATE INDEX idx_learners_class_id ON learners(primary_class_id);
CREATE INDEX idx_learners_proficiency ON learners(proficiency_level);
CREATE INDEX idx_learners_is_enrolled ON learners(is_enrolled);

-- ============================================================================
-- CLASS ENROLLMENT JUNCTION TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS class_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  
  enrollment_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE,
  
  UNIQUE(learner_id, class_id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_class_enrollments_learner_id ON class_enrollments(learner_id);
CREATE INDEX idx_class_enrollments_class_id ON class_enrollments(class_id);

-- ============================================================================
-- BOOKS TABLE (Islamic curriculum)
-- ============================================================================
CREATE TABLE IF NOT EXISTS books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  author VARCHAR(150),
  description TEXT,
  book_type book_type NOT NULL,  -- quran, hadith, fiqh, aqidah, seerah, arabic, other
  
  -- Content Structure
  total_chapters INT DEFAULT 0,
  language VARCHAR(10) DEFAULT 'ar',  -- ar = Arabic, en = English
  isbn VARCHAR(20),
  publisher VARCHAR(150),
  publication_year INT,
  
  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  is_published BOOLEAN DEFAULT FALSE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_books_is_active ON books(is_active);
CREATE INDEX idx_books_book_type ON books(book_type);
CREATE INDEX idx_books_language ON books(language);

-- ============================================================================
-- CHAPTERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  chapter_number INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  
  -- Content
  content_text TEXT,
  estimated_duration_minutes INT,  -- Time to complete
  
  -- Ordering
  sequence_order INT NOT NULL,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(book_id, chapter_number)
);

CREATE INDEX idx_chapters_book_id ON chapters(book_id);
CREATE INDEX idx_chapters_sequence ON chapters(book_id, sequence_order);

-- ============================================================================
-- LESSONS TABLE (Actual lesson content and assignments)
-- ============================================================================
CREATE TABLE IF NOT EXISTS lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  
  title VARCHAR(255) NOT NULL,
  description TEXT,
  
  -- Content Type & Storage
  content_type content_type NOT NULL,
  content_url TEXT,  -- URL for video, PDF, etc.
  content_text TEXT,  -- For text-based lessons
  
  -- YouTube Integration
  youtube_video_id VARCHAR(50),
  youtube_embed_url TEXT,
  
  -- Cloudinary Integration
  cloudinary_public_id VARCHAR(255),
  cloudinary_url TEXT,
  
  -- Assignment Info
  has_assignment BOOLEAN DEFAULT FALSE,
  assignment_title VARCHAR(255),
  assignment_description TEXT,
  assignment_due_date TIMESTAMP WITH TIME ZONE,
  
  -- Ordering
  sequence_order INT NOT NULL DEFAULT 0,
  
  -- Teacher Info
  teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  
  -- Status
  is_published BOOLEAN DEFAULT FALSE,
  is_archived BOOLEAN DEFAULT FALSE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_lessons_book_id ON lessons(book_id);
CREATE INDEX idx_lessons_chapter_id ON lessons(chapter_id);
CREATE INDEX idx_lessons_teacher_id ON lessons(teacher_id);
CREATE INDEX idx_lessons_is_published ON lessons(is_published);
CREATE INDEX idx_lessons_content_type ON lessons(content_type);

-- ============================================================================
-- LESSON ASSIGNMENTS TABLE (Many-to-Many: Lessons to Classes/Learners)
-- ============================================================================
CREATE TABLE IF NOT EXISTS lesson_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  
  -- Can be assigned to learner directly or to class
  learner_id UUID REFERENCES learners(id) ON DELETE CASCADE,
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
  
  assigned_by_teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  
  assignment_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  due_date TIMESTAMP WITH TIME ZONE,
  
  -- Status
  is_optional BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CHECK (learner_id IS NOT NULL OR class_id IS NOT NULL)
);

CREATE INDEX idx_lesson_assignments_lesson ON lesson_assignments(lesson_id);
CREATE INDEX idx_lesson_assignments_learner ON lesson_assignments(learner_id);
CREATE INDEX idx_lesson_assignments_class ON lesson_assignments(class_id);

-- ============================================================================
-- PROGRESS TABLE (Track learner progress)
-- ============================================================================
CREATE TABLE IF NOT EXISTS progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  
  -- Progress Status
  status lesson_status DEFAULT 'not_started',
  
  -- Scoring
  manual_score DECIMAL(5,2),  -- Teacher-assigned score (0-100)
  auto_score DECIMAL(5,2),    -- System calculated score
  
  -- Timing
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  time_spent_seconds INT DEFAULT 0,
  
  -- Completion Percentage
  completion_percentage INT DEFAULT 0,  -- 0-100
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(learner_id, lesson_id),
  CHECK (manual_score IS NULL OR (manual_score >= 0 AND manual_score <= 100)),
  CHECK (auto_score IS NULL OR (auto_score >= 0 AND auto_score <= 100))
);

CREATE INDEX idx_progress_learner_id ON progress(learner_id);
CREATE INDEX idx_progress_lesson_id ON progress(lesson_id);
CREATE INDEX idx_progress_status ON progress(status);
CREATE INDEX idx_progress_learner_lesson ON progress(learner_id, lesson_id);

-- ============================================================================
-- ASSIGNMENTS TABLE (Learner submissions)
-- ============================================================================
CREATE TABLE IF NOT EXISTS assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  
  -- Submission Details
  submission_type submission_type NOT NULL,
  submission_text TEXT,  -- For text submissions
  submission_url TEXT,   -- For file/media submissions
  cloudinary_public_id VARCHAR(255),  -- Cloudinary storage reference
  
  -- Grading
  marks_obtained DECIMAL(5,2),
  total_marks DECIMAL(5,2) DEFAULT 100,
  feedback_text TEXT,
  feedback_audio_url TEXT,  -- Teacher can provide voice feedback
  
  -- Status
  submission_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  graded_at TIMESTAMP WITH TIME ZONE,
  is_graded BOOLEAN DEFAULT FALSE,
  graded_by_teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_assignments_learner_id ON assignments(learner_id);
CREATE INDEX idx_assignments_lesson_id ON assignments(lesson_id);
CREATE INDEX idx_assignments_is_graded ON assignments(is_graded);
CREATE INDEX idx_assignments_submission_date ON assignments(submission_date);

-- ============================================================================
-- VOICE NOTES TABLE (Learner voice submissions) - FIXED INDEX SYNTAX
-- ============================================================================
CREATE TABLE IF NOT EXISTS voice_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE,
  
  -- Voice Note Details
  media_url TEXT NOT NULL,  -- Cloudinary URL
  cloudinary_public_id VARCHAR(255) NOT NULL,
  file_size_bytes INT,
  duration_seconds INT,
  transcription TEXT,  -- Optional: voice-to-text
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_voice_notes_learner_id ON voice_notes(learner_id);
CREATE INDEX idx_voice_notes_lesson_id ON voice_notes(lesson_id);

-- ============================================================================
-- PERFORMANCE ANALYTICS TABLE (KPI and metrics)
-- ============================================================================
CREATE TABLE IF NOT EXISTS performance_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  
  -- KPI Metrics
  total_lessons_assigned INT DEFAULT 0,
  total_lessons_completed INT DEFAULT 0,
  completion_percentage DECIMAL(5,2) DEFAULT 0,  -- %
  average_score DECIMAL(5,2),
  
  -- Performance
  time_spent_hours DECIMAL(8,2) DEFAULT 0,
  assignments_submitted INT DEFAULT 0,
  assignments_graded INT DEFAULT 0,
  average_assignment_score DECIMAL(5,2),
  
  -- Grouping/Ranking
  proficiency_level VARCHAR(50),  -- beginner, intermediate, advanced
  class_ranking INT,  -- Rank within class
  book_ranking INT,   -- Rank for this book
  
  -- Period
  period_start_date DATE,
  period_end_date DATE,
  
  -- Metadata
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(learner_id, book_id)
);

CREATE INDEX idx_performance_learner_id ON performance_analytics(learner_id);
CREATE INDEX idx_performance_book_id ON performance_analytics(book_id);
CREATE INDEX idx_performance_proficiency ON performance_analytics(proficiency_level);

-- ============================================================================
-- LEARNER GROUPS TABLE (Grouping learners by proficiency)
-- ============================================================================
CREATE TABLE IF NOT EXISTS learner_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_name VARCHAR(150) NOT NULL,
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
  book_id UUID REFERENCES books(id) ON DELETE CASCADE,
  
  -- Group Settings
  proficiency_level VARCHAR(50) NOT NULL,  -- beginner, intermediate, advanced
  description TEXT,
  
  -- Group Management
  created_by_teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  
  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_learner_groups_class_id ON learner_groups(class_id);
CREATE INDEX idx_learner_groups_book_id ON learner_groups(book_id);
CREATE INDEX idx_learner_groups_proficiency ON learner_groups(proficiency_level);

-- ============================================================================
-- LEARNER GROUP MEMBERSHIP TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS learner_group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES learner_groups(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(group_id, learner_id)
);

CREATE INDEX idx_group_members_group_id ON learner_group_members(group_id);
CREATE INDEX idx_group_members_learner_id ON learner_group_members(learner_id);

-- ============================================================================
-- PAYMENTS TABLE (Subscription management)
-- ============================================================================
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  
  -- Payment Details
  amount DECIMAL(10,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'UGX',
  payment_method VARCHAR(50),  -- mobile_money, card, bank_transfer, etc.
  
  -- Subscription
  subscription_month INT,  -- Month of subscription (e.g., 1-12)
  subscription_year INT,   -- Year of subscription
  
  -- Status
  payment_status payment_status DEFAULT 'pending',
  
  -- Transaction
  transaction_id VARCHAR(255) UNIQUE,
  reference_number VARCHAR(255),
  
  -- Timing
  payment_date TIMESTAMP WITH TIME ZONE,
  due_date DATE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_payments_learner_id ON payments(learner_id);
CREATE INDEX idx_payments_status ON payments(payment_status);
CREATE INDEX idx_payments_payment_date ON payments(payment_date);

-- ============================================================================
-- NOTIFICATIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- Notification Content
  type VARCHAR(50),  -- assignment_due, lesson_assigned, progress_update, etc.
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  data JSONB,  -- Additional context data
  
  -- Status
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- ============================================================================
-- MESSAGES TABLE (Private and group communication)
-- ============================================================================
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- Recipient can be single user or group
  recipient_id UUID REFERENCES users(id) ON DELETE CASCADE,  -- NULL for group messages
  group_id UUID REFERENCES learner_groups(id) ON DELETE CASCADE,
  
  -- Message Content
  content TEXT NOT NULL,
  attachment_url TEXT,  -- Optional file attachment
  cloudinary_public_id VARCHAR(255),
  
  -- Status
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP WITH TIME ZONE,
  is_edited BOOLEAN DEFAULT FALSE,
  edited_at TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CHECK (recipient_id IS NOT NULL OR group_id IS NOT NULL)
);

CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX idx_messages_group_id ON messages(group_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_messages_is_read ON messages(is_read);

-- ============================================================================
-- MEDIA TABLE (Centralized media management)
-- ============================================================================
CREATE TABLE IF NOT EXISTS media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  uploaded_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- Media Details
  file_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(50),  -- pdf, image, video, audio, document
  file_size_bytes INT,
  mime_type VARCHAR(50),
  
  -- Cloudinary Reference
  cloudinary_public_id VARCHAR(255) UNIQUE,
  cloudinary_url TEXT UNIQUE,
  
  -- Metadata
  duration_seconds INT,  -- For audio/video files
  width INT,  -- For images
  height INT,
  
  -- Tagging
  tags TEXT[],
  
  -- Status
  is_public BOOLEAN DEFAULT FALSE,
  
  -- Relationships
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  book_id UUID REFERENCES books(id) ON DELETE SET NULL,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_media_uploaded_by ON media(uploaded_by_user_id);
CREATE INDEX idx_media_cloudinary_id ON media(cloudinary_public_id);
CREATE INDEX idx_media_lesson_id ON media(lesson_id);
CREATE INDEX idx_media_book_id ON media(book_id);

-- ============================================================================
-- SESSIONS TABLE (User session tracking)
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- Session Details
  token VARCHAR(500),
  ip_address VARCHAR(45),
  user_agent TEXT,
  
  -- Timing
  login_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  logout_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  
  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_sessions_is_active ON user_sessions(is_active);

-- ============================================================================
-- AUDIT LOG TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  
  table_name VARCHAR(100),
  action VARCHAR(20),  -- INSERT, UPDATE, DELETE
  record_id UUID,
  old_values JSONB,
  new_values JSONB,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_table_name ON audit_logs(table_name);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- ============================================================================
-- SYSTEM SETTINGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value VARCHAR(500),
  setting_type VARCHAR(50),  -- string, number, boolean, json
  description TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- INSERT DEFAULT ROLES AND PERMISSIONS
-- ============================================================================
INSERT INTO roles_permissions (role_name, allowed_actions)
VALUES
  ('owner', '{"create_user","edit_user","delete_user","create_teacher","edit_teacher","create_learner","edit_learner","manage_classes","manage_books","manage_lessons","view_analytics","manage_payments","manage_system_settings","create_admin"}'),
  ('admin', '{"create_user","edit_user","view_analytics","manage_payments","generate_reports","manage_notifications"}'),
  ('teacher', '{"upload_lessons","mark_progress","upload_assignments","grade_assignments","view_class_analytics","send_messages","create_groups"}'),
  ('learner', '{"view_lessons","submit_assignments","view_progress","view_messages","download_materials","submit_voice_notes"}'),
  ('parent', '{"view_child_progress","view_child_lessons","send_messages","view_analytics"}')
ON CONFLICT (role_name) DO NOTHING;

-- ============================================================================
-- DEFAULT SYSTEM SETTINGS
-- ============================================================================
INSERT INTO system_settings (setting_key, setting_value, setting_type, description)
VALUES
  ('monthly_subscription_fee_ugx', '10000', 'number', 'Monthly subscription fee in UGX currency'),
  ('max_learners_per_class', '30', 'number', 'Maximum learners allowed per class'),
  ('max_voice_note_size_mb', '50', 'number', 'Maximum voice note file size in MB'),
  ('max_assignment_file_size_mb', '100', 'number', 'Maximum assignment file size in MB'),
  ('assignment_grace_period_hours', '24', 'number', 'Grace period for late submission in hours'),
  ('notification_email_enabled', 'true', 'boolean', 'Enable email notifications'),
  ('cloudinary_folder', 'almuntahha-lms', 'string', 'Cloudinary folder for media storage'),
  ('site_language', 'en', 'string', 'Default site language'),
  ('timezone', 'Africa/Kampala', 'string', 'System timezone')
ON CONFLICT (setting_key) DO NOTHING;

-- ============================================================================
-- USEFUL VIEWS FOR COMMON QUERIES
-- ============================================================================

-- View: Learner Dashboard Summary
CREATE OR REPLACE VIEW learner_dashboard_summary AS
SELECT
  l.id as learner_id,
  u.first_name,
  u.last_name,
  u.email,
  COUNT(DISTINCT la.lesson_id) as total_lessons_assigned,
  COUNT(DISTINCT CASE WHEN p.status = 'completed' THEN p.lesson_id END) as lessons_completed,
  ROUND(100.0 * COUNT(DISTINCT CASE WHEN p.status = 'completed' THEN p.lesson_id END) / 
    NULLIF(COUNT(DISTINCT la.lesson_id), 0), 2) as completion_percentage,
  AVG(p.manual_score) as average_score,
  MAX(p.updated_at) as last_activity
FROM learners l
JOIN users u ON l.user_id = u.id
LEFT JOIN lesson_assignments la ON l.id = la.learner_id
LEFT JOIN progress p ON l.id = p.learner_id
GROUP BY l.id, u.first_name, u.last_name, u.email;

-- View: Class Performance Summary
CREATE OR REPLACE VIEW class_performance_summary AS
SELECT
  c.id as class_id,
  c.name as class_name,
  t.user_id as teacher_id,
  tu.first_name || ' ' || tu.last_name as teacher_name,
  COUNT(DISTINCT ce.learner_id) as total_learners,
  COUNT(DISTINCT la.lesson_id) as total_lessons_assigned,
  ROUND(AVG(p.completion_percentage), 2) as avg_completion_percentage,
  ROUND(AVG(p.manual_score), 2) as avg_score
FROM classes c
JOIN teachers t ON c.teacher_id = t.id
JOIN users tu ON t.user_id = tu.id
LEFT JOIN class_enrollments ce ON c.id = ce.class_id
LEFT JOIN lesson_assignments la ON c.id = la.class_id
LEFT JOIN progress p ON la.lesson_id = p.lesson_id
GROUP BY c.id, c.name, t.user_id, tu.first_name, tu.last_name;

-- View: Book Completion Stats
CREATE OR REPLACE VIEW book_completion_stats AS
SELECT
  b.id as book_id,
  b.title,
  COUNT(DISTINCT ch.id) as total_chapters,
  COUNT(DISTINCT l.id) as total_lessons,
  COUNT(DISTINCT p.learner_id) as learners_started,
  COUNT(DISTINCT CASE WHEN p.status = 'completed' THEN p.learner_id END) as learners_completed,
  ROUND(100.0 * COUNT(DISTINCT CASE WHEN p.status = 'completed' THEN p.learner_id END) /
    NULLIF(COUNT(DISTINCT p.learner_id), 0), 2) as overall_completion_rate
FROM books b
LEFT JOIN chapters ch ON b.id = ch.book_id
LEFT JOIN lessons l ON b.id = l.book_id
LEFT JOIN progress p ON l.id = p.lesson_id
GROUP BY b.id, b.title;

-- ============================================================================
-- FUNCTIONS FOR COMMON OPERATIONS
-- ============================================================================

-- Function: Update learner proficiency level based on completion
CREATE OR REPLACE FUNCTION update_learner_proficiency()
RETURNS TRIGGER AS $$
BEGIN
  -- Update proficiency based on completion percentage
  UPDATE learners
  SET proficiency_level = CASE
    WHEN (SELECT ROUND(AVG(completion_percentage), 0) FROM performance_analytics WHERE learner_id = NEW.learner_id) >= 80 THEN 'advanced'
    WHEN (SELECT ROUND(AVG(completion_percentage), 0) FROM performance_analytics WHERE learner_id = NEW.learner_id) >= 50 THEN 'intermediate'
    ELSE 'beginner'
  END
  WHERE id = NEW.learner_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_proficiency_trigger
AFTER UPDATE OF completion_percentage ON performance_analytics
FOR EACH ROW
EXECUTE FUNCTION update_learner_proficiency();

-- Function: Auto-update progress completion percentage
CREATE OR REPLACE FUNCTION update_progress_completion()
RETURNS TRIGGER AS $$
BEGIN
  NEW.completion_percentage = CASE
    WHEN NEW.status = 'completed' THEN 100
    WHEN NEW.status = 'in_progress' THEN COALESCE(NEW.completion_percentage, 50)
    WHEN NEW.status = 'submitted' THEN 75
    ELSE 0
  END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER progress_completion_trigger
BEFORE INSERT OR UPDATE ON progress
FOR EACH ROW
EXECUTE FUNCTION update_progress_completion();

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY (RLS) - Optional but Recommended
-- ============================================================================
-- Note: RLS policies would go here. Comment out if not using RLS initially.
-- The following is a template for future implementation:
/*
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE learners ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress ENABLE ROW LEVEL SECURITY;

-- Policy: Learners can only see their own data
CREATE POLICY learner_data_policy ON progress
  FOR SELECT
  USING (learner_id = (SELECT id FROM learners WHERE user_id = auth.uid()));
*/

-- ============================================================================
-- GRANT PERMISSIONS (Optional - for public schema access)
-- ============================================================================
-- Note: Adjust based on your authentication model
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================
