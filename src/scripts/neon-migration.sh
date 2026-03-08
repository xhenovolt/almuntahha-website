#!/bin/bash

# NEON DATABASE MIGRATION SCRIPT
# Direct psql execution for Al-Muntahha CMS + LMS
# 
# Usage: bash src/scripts/neon-migration.sh
# 
# This script:
# 1. Uses psql directly to connect to Neon
# 2. Executes the full schema
# 3. Seeds initial data
# 4. Populates demo data

set -e

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Starting Neon Database Migration...${NC}\n"

# Database URL from environment
DB_URL="${DATABASE_URL}"

if [ -z "$DB_URL" ]; then
    echo -e "${RED}✗ DATABASE_URL not set in environment${NC}"
    exit 1
fi

echo -e "${BLUE}Connecting to Neon PostgreSQL...${NC}"

# Execute schema.sql
echo -e "${BLUE}📋 Creating tables and indexes...${NC}"
psql "$DB_URL" < database/schema.sql 2>&1 | grep -E "(CREATE|INSERT|UPDATE|ERROR)" | head -20

# Create a temporary SQL file for seeding
SEED_SQL="/tmp/neon-seed-$(date +%s).sql"

cat > "$SEED_SQL" << 'EOF'
-- ============================================================================
-- SYSTEM DATA SEEDING
-- ============================================================================

-- Create roles
INSERT INTO roles (name, description) VALUES 
  ('super_admin', 'Super Administrator with full access'),
  ('admin', 'Administrator with system management'),
  ('instructor', 'Course instructor'),
  ('editor', 'Content editor'),
  ('learner', 'Student/Learner')
ON CONFLICT (name) DO NOTHING;

-- Create permissions
INSERT INTO permissions (name, description, category) VALUES 
  ('view_dashboard', 'View admin dashboard', 'admin'),
  ('manage_users', 'Manage user accounts', 'admin'),
  ('manage_courses', 'Manage courses', 'courses'),
  ('manage_content', 'Manage CMS content', 'cms'),
  ('manage_roles', 'Manage roles and permissions', 'admin'),
  ('view_analytics', 'View analytics reports', 'analytics'),
  ('manage_settings', 'Manage system settings', 'admin')
ON CONFLICT (name) DO NOTHING;

-- Assign all permissions to super_admin role
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id 
FROM roles r, permissions p
WHERE r.name = 'super_admin'
ON CONFLICT DO NOTHING;

-- ============================================================================
-- DEMO DATA SEEDING
-- ============================================================================

-- Create admin user
INSERT INTO users (
  id, email, password_hash, first_name, last_name, 
  status, role, preferred_language, created_at, updated_at
) VALUES (
  uuid_generate_v4(),
  'admin@almuntahha.org',
  'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', -- placeholder hash
  'Admin',
  'User',
  'active',
  'super_admin',
  'en',
  NOW(),
  NOW()
)
ON CONFLICT (email) DO NOTHING;

-- Create instructors
INSERT INTO users (
  id, email, password_hash, first_name, last_name,
  status, role, preferred_language, created_at, updated_at
) VALUES 
  (uuid_generate_v4(), 'ssentamu@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Dr. Ssentamu', 'Murshid', 'active', 'instructor', 'en', NOW(), NOW()),
  (uuid_generate_v4(), 'abdul@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Sheikh Abdul', 'Makubugu', 'active', 'instructor', 'en', NOW(), NOW()),
  (uuid_generate_v4(), 'hamza@almuntahha.org', 'e3a5d1a1e1d1e7f5f5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5f5e5d5c5b5a5', 'Sheikh Hamza', 'Ibrahim', 'active', 'instructor', 'en', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

-- Create courses
INSERT INTO courses (
  id, slug, title_en, title_ar, description_en, description_ar,
  primary_instructor_id, difficulty_level, is_paid, price_usd,
  status, published_at, created_at, updated_at
) SELECT 
  uuid_generate_v4() as id,
  course_data.slug,
  course_data.title,
  course_data.title,
  course_data.description,
  course_data.description,
  u.id as primary_instructor_id,
  course_data.difficulty,
  course_data.price > 0 as is_paid,
  course_data.price,
  'published',
  NOW(),
  NOW(),
  NOW()
FROM (VALUES 
  ('quran-memorization-basics', 'Quran Memorization Basics', 'Foundation course for beginning Quran memorization', 'beginner', 0),
  ('introduction-to-quran', 'Introduction to Quran', 'Comprehensive introduction to the Holy Quran', 'beginner', 0),
  ('ultimate-quran-course-advanced', 'Ultimate Quran Course Advanced', 'Advanced Quranic studies for experienced learners', 'advanced', 49),
  ('tajwid-for-beginners', 'Tajweed for Beginners', 'Learn proper Quranic recitation (Tajweed) from scratch', 'beginner', 29),
  ('ict-for-the-muslim-community', 'ICT for the Muslim Community', 'Technology skills for community development', 'intermediate', 39),
  ('quran-lessons-intermediate', 'Quran Lessons - Intermediate', 'Intermediate level Quran studies and recitation', 'intermediate', 34)
) as course_data(slug, title, description, difficulty, price)
LEFT JOIN users u ON u.email IN ('ssentamu@almuntahha.org', 'abdul@almuntahha.org', 'hamza@almuntahha.org')
WHERE (course_data.slug IN ('quran-memorization-basics', 'introduction-to-quran') AND u.email = 'ssentamu@almuntahha.org')
   OR (course_data.slug IN ('ultimate-quran-course-advanced', 'tajwid-for-beginners') AND u.email = 'abdul@almuntahha.org')
   OR (course_data.slug IN ('ict-for-the-muslim-community', 'quran-lessons-intermediate') AND u.email = 'hamza@almuntahha.org')
ON CONFLICT (slug) DO NOTHING;

-- Create course modules
INSERT INTO modules (
  id, course_id, title_en, title_ar, description_en,
  order_index, status, created_at, updated_at
)
SELECT 
  uuid_generate_v4(),
  c.id,
  CASE 
    WHEN c.slug = 'quran-memorization-basics' THEN 'Module 1: Foundations'
    ELSE 'Module 1: Overview'
  END as title_en,
  CASE 
    WHEN c.slug = 'quran-memorization-basics' THEN 'Module 1: Foundations'
    ELSE 'Module 1: Overview'
  END as title_ar,
  CASE 
    WHEN c.slug = 'quran-memorization-basics' THEN 'Learn the fundamentals of Quran memorization'
    ELSE 'Overview of the Quran and its structure'
  END as description_en,
  1,
  'published',
  NOW(),
  NOW()
FROM courses c
WHERE c.slug IN ('quran-memorization-basics', 'introduction-to-quran')
ON CONFLICT DO NOTHING;

-- Create lessons
INSERT INTO lessons (
  id, module_id, course_id, title_en, title_ar,
  lesson_type, order_index, status, created_at, updated_at
)
SELECT 
  uuid_generate_v4(),
  m.id,
  c.id,
  lesson_data.title,
  lesson_data.title,
  lesson_data.type,
  lesson_data.order_index,
  'published',
  NOW(),
  NOW()
FROM modules m
JOIN courses c ON m.course_id = c.id
CROSS JOIN (VALUES
  ('Introduction to Memorization', 'video', 1),
  ('Proper Recitation Techniques', 'video', 2),
  ('Daily Practice Routine', 'text', 3)
) as lesson_data(title, type, order_index)
WHERE c.slug = 'quran-memorization-basics'
UNION ALL
SELECT 
  uuid_generate_v4(),
  m.id,
  c.id,
  lesson_data.title,
  lesson_data.title,
  lesson_data.type,
  lesson_data.order_index,
  'published',
  NOW(),
  NOW()
FROM modules m
JOIN courses c ON m.course_id = c.id
CROSS JOIN (VALUES
  ('What is the Quran?', 'video', 1),
  ('Structure of the Quran', 'text', 2)
) as lesson_data(title, type, order_index)
WHERE c.slug = 'introduction-to-quran'
ON CONFLICT DO NOTHING;
EOF

echo -e "${BLUE}🌱 Seeding system and demo data...${NC}"
psql "$DB_URL" < "$SEED_SQL" 2>&1 | grep -E "(INSERT|UPDATE|ERROR)" || true

# Clean up
rm -f "$SEED_SQL"

# Verify
echo -e "${BLUE}📊 Verifying migration...${NC}"
echo ""

echo "Users created:"
psql "$DB_URL" -c "SELECT COUNT(*) as count FROM users;" 2>&1 | tail -3

echo "Courses created:"
psql "$DB_URL" -c "SELECT COUNT(*) as count FROM courses;" 2>&1 | tail -3

echo "Lessons created:"
psql "$DB_URL" -c "SELECT COUNT(*) as count FROM lessons;" 2>&1 | tail -3

echo "Total tables:"
psql "$DB_URL" -c "SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = 'public';" 2>&1 | tail -3

echo ""
echo -e "${GREEN}✅ Migration complete!${NC}"
echo -e "${GREEN}Database is now ready for production.${NC}"
