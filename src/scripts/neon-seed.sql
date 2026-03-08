-- ============================================================================
-- AL-MUNTAHHA NEON DATABASE SEEDING
-- ============================================================================
-- This file seeds the Neon database with:
-- 1. System roles and permissions
-- 2. Demo users (admin, instructors, students)
-- 3. Sample courses, modules, and lessons
-- 4. Initial configuration

-- ============================================================================
-- SYSTEM ROLES
-- ============================================================================

INSERT INTO roles (id, name, description, level, created_at, updated_at) VALUES 
  (1, 'super_admin', 'Super Administrator with full system access', 1, NOW(), NOW()),
  (2, 'admin', 'Administrator with system management capabilities', 2, NOW(), NOW()),
  (3, 'instructor', 'Course instructor who can create and manage courses', 3, NOW(), NOW()),
  (4, 'editor', 'Content editor for CMS management', 4, NOW(), NOW()),
  (5, 'learner', 'Student or learner in the system', 5, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- SYSTEM PERMISSIONS
-- ============================================================================

INSERT INTO permissions (id, name, slug, description, category, created_at) VALUES 
  (1, 'View Dashboard', 'view_dashboard', 'Access the admin dashboard', 'admin', NOW()),
  (2, 'Manage Users', 'manage_users', 'Create, update, delete user accounts', 'admin', NOW()),
  (3, 'Manage Courses', 'manage_courses', 'Create, update, delete courses', 'courses', NOW()),
  (4, 'Manage Lessons', 'manage_lessons', 'Create, update, delete lessons', 'courses', NOW()),
  (5, 'Manage Content', 'manage_content', 'Manage CMS content and pages', 'cms', NOW()),
  (6, 'Manage Roles', 'manage_roles', 'Manage system roles and permissions', 'admin', NOW()),
  (7, 'View Analytics', 'view_analytics', 'View system analytics and reports', 'analytics', NOW())
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- ROLE PERMISSIONS
-- ============================================================================

INSERT INTO role_permissions (role_id, permission_id) VALUES 
  -- Super Admin has all permissions
  (1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6), (1, 7),
  -- Admin has most permissions except role management
  (2, 1), (2, 2), (2, 3), (2, 4), (2, 5), (2, 7),
  -- Instructor can manage courses and lessons
  (3, 3), (3, 4),
  -- Editor can manage content
  (4, 5),
  -- Learner can view dashboard
  (5, 1)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- DEMO USERS
-- ============================================================================

INSERT INTO users (id, email, password_hash, first_name, last_name, status, role, preferred_language, created_at, updated_at) VALUES 
  ('550e8400-e29b-41d4-a716-446655440001'::uuid, 'admin@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Admin', 'User', 'active', 'super_admin', 'en', NOW(), NOW()),
  ('550e8400-e29b-41d4-a716-446655440002'::uuid, 'ssentamu@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Dr. Ssentamu', 'Murshid', 'active', 'instructor', 'en', NOW(), NOW()),
  ('550e8400-e29b-41d4-a716-446655440003'::uuid, 'abdul@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Sheikh Abdul', 'Makubugu', 'active', 'instructor', 'en', NOW(), NOW()),
  ('550e8400-e29b-41d4-a716-446655440004'::uuid, 'hamza@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Sheikh Hamza', 'Ibrahim', 'active', 'instructor', 'en', NOW(), NOW()),
  ('550e8400-e29b-41d4-a716-446655440005'::uuid, 'student@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Sample', 'Student', 'active', 'learner', 'en', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

-- ============================================================================
-- DEMO COURSES
-- ============================================================================

INSERT INTO courses (
  id, slug, title_en, title_ar, description_en, description_ar,
  primary_instructor_id, difficulty_level, is_paid, price_usd,
  status, published_at, created_at, updated_at
) VALUES 
  ('650e8400-e29b-41d4-a716-446655440001'::uuid, 'quran-memorization-basics', 
   'Quran Memorization Basics', 'أساسيات حفظ القرآن',
   'Foundation course for beginning Quran memorization with Dr. Ssentamu Murshid',
   'دورة أساسية لبدء حفظ القرآن الكريم',
   '550e8400-e29b-41d4-a716-446655440002'::uuid, 'beginner', false, 0,
   'published', NOW(), NOW(), NOW()),
  
  ('650e8400-e29b-41d4-a716-446655440002'::uuid, 'introduction-to-quran',
   'Introduction to Quran', 'مقدمة في القرآن الكريم',
   'Comprehensive introduction to the Holy Quran and its structure',
   'مقدمة شاملة إلى القرآن الكريم وهيكله',
   '550e8400-e29b-41d4-a716-446655440002'::uuid, 'beginner', false, 0,
   'published', NOW(), NOW(), NOW()),
  
  ('650e8400-e29b-41d4-a716-446655440003'::uuid, 'ultimate-quran-course-advanced',
   'Ultimate Quran Course Advanced', 'دورة القرآن المتقدمة',
   'Advanced Quranic studies for experienced learners with Sheikh Abdul Fattaha Makubugu',
   'دراسات قرآنية متقدمة للمتعلمين المتقدمين',
   '550e8400-e29b-41d4-a716-446655440003'::uuid, 'advanced', true, 49,
   'published', NOW(), NOW(), NOW()),
  
  ('650e8400-e29b-41d4-a716-446655440004'::uuid, 'tajwid-for-beginners',
   'Tajweed for Beginners', 'التجويد للمبتدئين',
   'Learn proper Quranic recitation (Tajweed) from scratch',
   'تعلم التجويد الصحيح من الصفر',
   '550e8400-e29b-41d4-a716-446655440003'::uuid, 'beginner', true, 29,
   'published', NOW(), NOW(), NOW()),
  
  ('650e8400-e29b-41d4-a716-446655440005'::uuid, 'ict-for-the-muslim-community',
   'ICT for the Muslim Community', 'تكنولوجيا المعلومات للمجتمع الإسلامي',
   'Technology skills for community development with Sheikh Hamza Ibrahim',
   'مهارات التكنولوجيا لتطوير المجتمع',
   '550e8400-e29b-41d4-a716-446655440004'::uuid, 'intermediate', true, 39,
   'published', NOW(), NOW(), NOW()),
  
  ('650e8400-e29b-41d4-a716-446655440006'::uuid, 'quran-lessons-intermediate',
   'Quran Lessons - Intermediate', 'دروس القرآن - المستوى المتوسط',
   'Intermediate level Quran studies and recitation',
   'دراسات قرآنية بمستوى متوسط',
   '550e8400-e29b-41d4-a716-446655440004'::uuid, 'intermediate', true, 34,
   'published', NOW(), NOW(), NOW())
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- COURSE MODULES
-- ============================================================================

INSERT INTO modules (id, course_id, title_en, title_ar, description_en, order_index, status, created_at, updated_at) VALUES 
  ('750e8400-e29b-41d4-a716-446655440001'::uuid, '650e8400-e29b-41d4-a716-446655440001'::uuid,
   'Module 1: Foundations', 'الوحدة 1: الأساسيات',
   'Learn the fundamentals of Quran memorization', 1, 'published', NOW(), NOW()),
  
  ('750e8400-e29b-41d4-a716-446655440002'::uuid, '650e8400-e29b-41d4-a716-446655440002'::uuid,
   'Module 1: Overview', 'الوحدة 1: نظرة عامة',
   'Overview of the Quran and its structure', 1, 'published', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- LESSONS
-- ============================================================================

INSERT INTO lessons (id, module_id, course_id, title_en, title_ar, lesson_type, order_index, status, created_at, updated_at) VALUES 
  ('850e8400-e29b-41d4-a716-446655440001'::uuid, '750e8400-e29b-41d4-a716-446655440001'::uuid, '650e8400-e29b-41d4-a716-446655440001'::uuid,
   'Introduction to Memorization', 'مقدمة في الحفظ',
   'video', 1, 'published', NOW(), NOW()),
  
  ('850e8400-e29b-41d4-a716-446655440002'::uuid, '750e8400-e29b-41d4-a716-446655440001'::uuid, '650e8400-e29b-41d4-a716-446655440001'::uuid,
   'Proper Recitation Techniques', 'تقنيات القراءة الصحيحة',
   'video', 2, 'published', NOW(), NOW()),
  
  ('850e8400-e29b-41d4-a716-446655440003'::uuid, '750e8400-e29b-41d4-a716-446655440001'::uuid, '650e8400-e29b-41d4-a716-446655440001'::uuid,
   'Daily Practice Routine', 'روتين الممارسة اليومية',
   'text', 3, 'published', NOW(), NOW()),
  
  ('850e8400-e29b-41d4-a716-446655440004'::uuid, '750e8400-e29b-41d4-a716-446655440002'::uuid, '650e8400-e29b-41d4-a716-446655440002'::uuid,
   'What is the Quran?', 'ما هو القرآن؟',
   'video', 1, 'published', NOW(), NOW()),
  
  ('850e8400-e29b-41d4-a716-446655440005'::uuid, '750e8400-e29b-41d4-a716-446655440002'::uuid, '650e8400-e29b-41d4-a716-446655440002'::uuid,
   'Structure of the Quran', 'هيكل القرآن',
   'text', 2, 'published', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- ORGANIZATION SETTINGS
-- ============================================================================

INSERT INTO settings (id, key, value, created_at, updated_at) VALUES 
  ('950e8400-e29b-41d4-a716-446655440001'::uuid, 'site_name', 'Al-Muntahha', NOW(), NOW()),
  ('950e8400-e29b-41d4-a716-446655440002'::uuid, 'site_description', 'Islamic Non-Profit Organization', NOW(), NOW()),
  ('950e8400-e29b-41d4-a716-446655440003'::uuid, 'organization_email', 'info@almuntahha.org', NOW(), NOW()),
  ('950e8400-e29b-41d4-a716-446655440004'::uuid, 'organization_phone', '+1 (555) 123-4567', NOW(), NOW())
ON CONFLICT (key) DO NOTHING;

-- ============================================================================
-- COMPLETION MESSAGE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '✅ Database seeding complete!';
  RAISE NOTICE 'Users: %', (SELECT COUNT(*) FROM users);
  RAISE NOTICE 'Roles: %', (SELECT COUNT(*) FROM roles);
  RAISE NOTICE 'Courses: %', (SELECT COUNT(*) FROM courses);
  RAISE NOTICE 'Modules: %', (SELECT COUNT(*) FROM modules);
  RAISE NOTICE 'Lessons: %', (SELECT COUNT(*) FROM lessons);
END $$;
