-- ============================================================================
-- AL-MUNTAHHA NEON DATABASE SEEDING - CORRECTED
-- ============================================================================
-- Based on actual schema from schema.sql

-- ============================================================================
-- SYSTEM ROLES
-- ============================================================================

INSERT INTO roles (name, description, level, created_at, updated_at) VALUES 
  ('super_admin', 'Super Administrator with full system access', 1, NOW(), NOW()),
  ('admin', 'Administrator with system management capabilities', 2, NOW(), NOW()),
  ('instructor', 'Course instructor who can create and manage courses', 3, NOW(), NOW()),
  ('editor', 'Content editor for CMS management', 4, NOW(), NOW()),
  ('learner', 'Student or learner in the system', 5, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- SYSTEM PERMISSIONS
-- ============================================================================

INSERT INTO permissions (name, slug, description, category, created_at) VALUES 
  ('View Dashboard', 'view_dashboard', 'Access the admin dashboard', 'admin', NOW()),
  ('Manage Users', 'manage_users', 'Create, update, delete user accounts', 'admin', NOW()),
  ('Manage Courses', 'manage_courses', 'Create, update, delete courses', 'courses', NOW()),
  ('Manage Lessons', 'manage_lessons', 'Create, update, delete lessons', 'courses', NOW()),
  ('Manage Content', 'manage_content', 'Manage CMS content and pages', 'cms', NOW()),
  ('Manage Roles', 'manage_roles', 'Manage system roles and permissions', 'admin', NOW()),
  ('View Analytics', 'view_analytics', 'View system analytics and reports', 'analytics', NOW())
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- ROLE PERMISSIONS
-- ============================================================================

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'super_admin'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'admin' AND p.slug != 'manage_roles'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'instructor' AND p.slug IN ('manage_courses', 'manage_lessons')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'editor' AND p.slug = 'manage_content'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'learner' AND p.slug = 'view_dashboard'
ON CONFLICT DO NOTHING;

-- ============================================================================
-- DEMO USERS
-- ============================================================================

INSERT INTO users (
  username, email, password_hash, first_name, last_name, 
  status, role, preferred_language, created_at, updated_at
) VALUES 
  ('admin', 'admin@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Admin', 'User', 'active', 'super_admin', 'en', NOW(), NOW()),
  ('ssentamu', 'ssentamu@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Dr. Ssentamu', 'Murshid', 'active', 'instructor', 'en', NOW(), NOW()),
  ('abdul', 'abdul@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Sheikh Abdul', 'Makubugu', 'active', 'instructor', 'en', NOW(), NOW()),
  ('hamza', 'hamza@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Sheikh Hamza', 'Ibrahim', 'active', 'instructor', 'en', NOW(), NOW()),
  ('student', 'student@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Sample', 'Student', 'active', 'learner', 'en', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

-- ============================================================================
-- DEMO COURSES
-- ============================================================================

INSERT INTO courses (
  slug, title_en, title_ar, description_en, description_ar,
  primary_instructor_id, difficulty_level, is_paid,
  status, published_at, created_at, updated_at
)
SELECT 
  course_data.slug,
  course_data.title,
  course_data.title_ar,
  course_data.description,
  course_data.description_ar,
  u.id,
  course_data.difficulty,
  course_data.is_paid,
  'published',
  NOW(),
  NOW(),
  NOW()
FROM (VALUES 
  ('quran-memorization-basics', 'Quran Memorization Basics', 'أساسيات حفظ القرآن', 'Foundation course for beginning Quran memorization with Dr. Ssentamu Murshid', 'دورة أساسية لبدء حفظ القرآن الكريم', 'ssentamu@almuntahha.org', 'beginner', false),
  ('introduction-to-quran', 'Introduction to Quran', 'مقدمة في القرآن الكريم', 'Comprehensive introduction to the Holy Quran and its structure', 'مقدمة شاملة إلى القرآن الكريم وهيكله', 'ssentamu@almuntahha.org', 'beginner', false),
  ('ultimate-quran-course-advanced', 'Ultimate Quran Course Advanced', 'دورة القرآن المتقدمة', 'Advanced Quranic studies for experienced learners with Sheikh Abdul Fattaha Makubugu', 'دراسات قرآنية متقدمة للمتعلمين المتقدمين', 'abdul@almuntahha.org', 'advanced', true),
  ('tajwid-for-beginners', 'Tajweed for Beginners', 'التجويد للمبتدئين', 'Learn proper Quranic recitation (Tajweed) from scratch', 'تعلم التجويد الصحيح من الصفر', 'abdul@almuntahha.org', 'beginner', true),
  ('ict-for-the-muslim-community', 'ICT for the Muslim Community', 'تكنولوجيا المعلومات للمجتمع الإسلامي', 'Technology skills for community development with Sheikh Hamza Ibrahim', 'مهارات التكنولوجيا لتطوير المجتمع', 'hamza@almuntahha.org', 'intermediate', true),
  ('quran-lessons-intermediate', 'Quran Lessons - Intermediate', 'دروس القرآن - المستوى المتوسط', 'Intermediate level Quran studies and recitation', 'دراسات قرآنية بمستوى متوسط', 'hamza@almuntahha.org', 'intermediate', true)
) as course_data(slug, title, title_ar, description, description_ar, instructor_email, difficulty, is_paid)
LEFT JOIN users u ON u.email = course_data.instructor_email
WHERE u.role = 'instructor'
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- COURSE MODULES
-- ============================================================================

INSERT INTO modules (
  course_id, title_en, title_ar, description_en,
  order_index, status, created_at, updated_at
)
SELECT 
  c.id,
  CASE c.slug
    WHEN 'quran-memorization-basics' THEN 'Module 1: Foundations'
    ELSE 'Module 1: Overview'
  END,
  CASE c.slug
    WHEN 'quran-memorization-basics' THEN 'الوحدة 1: الأساسيات'
    ELSE 'الوحدة 1: نظرة عامة'
  END,
  CASE c.slug
    WHEN 'quran-memorization-basics' THEN 'Learn the fundamentals of Quran memorization'
    ELSE 'Overview of the Quran and its structure'
  END,
  1,
  'published',
  NOW(),
  NOW()
FROM courses c
WHERE c.slug IN ('quran-memorization-basics', 'introduction-to-quran')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- LESSONS
-- ============================================================================

INSERT INTO lessons (
  module_id, course_id, title_en, title_ar,
  lesson_type, order_index, status, created_at, updated_at
)
SELECT 
  m.id,
  c.id,
  lesson_data.title,
  lesson_data.title_ar,
  lesson_data.type,
  lesson_data.order_index,
  'published',
  NOW(),
  NOW()
FROM modules m
JOIN courses c ON m.course_id = c.id
CROSS JOIN (VALUES
  ('Introduction to Memorization', 'مقدمة في الحفظ', 'video', 1),
  ('Proper Recitation Techniques', 'تقنيات القراءة الصحيحة', 'video', 2),
  ('Daily Practice Routine', 'روتين الممارسة اليومية', 'text', 3)
) as lesson_data(title, title_ar, type, order_index)
WHERE c.slug = 'quran-memorization-basics'
UNION ALL
SELECT 
  m.id,
  c.id,
  lesson_data.title,
  lesson_data.title_ar,
  lesson_data.type,
  lesson_data.order_index,
  'published',
  NOW(),
  NOW()
FROM modules m
JOIN courses c ON m.course_id = c.id
CROSS JOIN (VALUES
  ('What is the Quran?', 'ما هو القرآن؟', 'video', 1),
  ('Structure of the Quran', 'هيكل القرآن', 'text', 2)
) as lesson_data(title, title_ar, type, order_index)
WHERE c.slug = 'introduction-to-quran'
ON CONFLICT DO NOTHING;

-- ============================================================================
-- COMPLETION MESSAGE
-- ============================================================================

DO $$
DECLARE
  user_count INT;
  role_count INT;
  course_count INT;
  module_count INT;
  lesson_count INT;
BEGIN
  SELECT COUNT(*) INTO user_count FROM users;
  SELECT COUNT(*) INTO role_count FROM roles;
  SELECT COUNT(*) INTO course_count FROM courses WHERE deleted_at IS NULL;
  SELECT COUNT(*) INTO module_count FROM modules;
  SELECT COUNT(*) INTO lesson_count FROM lessons;
  
  RAISE NOTICE '✅ Database seeding complete!';
  RAISE NOTICE 'Users: %', user_count;
  RAISE NOTICE 'Roles: %', role_count;
  RAISE NOTICE 'Courses: %', course_count;
  RAISE NOTICE 'Modules: %', module_count;
  RAISE NOTICE 'Lessons: %', lesson_count;
  RAISE NOTICE 'Ready for production!';
END $$;
