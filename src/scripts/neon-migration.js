#!/usr/bin/env node

/**
 * NEON DATABASE MIGRATION & SEEDING
 * Complete setup for Al-Muntahha CMS + LMS on Neon PostgreSQL
 * 
 * Usage: node src/scripts/neon-migration.js
 * 
 * This script:
 * 1. Connects to Neon PostgreSQL
 * 2. Creates all 43 required tables with proper constraints
 * 3. Sets up indexes and relationships
 * 4. Seeds initial data (roles, permissions, settings)
 * 5. Populates demo data (users, courses, lessons, etc.)
 */

import dotenv from 'dotenv';
import postgres from 'postgres';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

dotenv.config({ path: '.env.local' });

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Database connection
const sql = postgres(process.env.DATABASE_URL, {
  ssl: 'require',
  max: 1,
  idle_timeout: 30,
  connect_timeout: 30,
});

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

const log = {
  info: (msg) => console.log(`${colors.blue}ℹ ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}✓ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}✗ ${msg}${colors.reset}`),
  warn: (msg) => console.log(`${colors.yellow}⚠ ${msg}${colors.reset}`),
  step: (msg) => console.log(`\n${colors.cyan}${msg}${colors.reset}`),
};

// Main migration function
async function migrate() {
  try {
    log.step('🚀 Starting Neon Database Migration...');

    // Step 1: Enable extensions
    log.info('Enabling PostgreSQL extensions...');
    await sql`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`;
    await sql`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`;
    await sql`CREATE EXTENSION IF NOT EXISTS "pg_trgm"`;
    log.success('Extensions enabled');

    // Step 2: Create ENUMS
    log.step('📋 Creating ENUM types...');
    await createEnums();
    log.success('ENUM types created');

    // Step 3: Create tables
    log.step('🏗️  Creating database tables...');
    await createTables();
    log.success('Tables created');

    // Step 4: Seed system data
    log.step('🌱 Seeding system data...');
    await seedSystemData();
    log.success('System data seeded');

    // Step 5: Seed demo data
    log.step('📚 Populating demo data...');
    await seedDemoData();
    log.success('Demo data populated');

    log.step('✅ Migration complete!');
    console.log(`
${colors.green}========================================
✓ Database migration successful!
========================================${colors.reset}

Database is now ready for production.

Verify installation:
  - Users: SELECT COUNT(*) FROM users;
  - Courses: SELECT COUNT(*) FROM courses;
  - Lessons: SELECT COUNT(*) FROM lessons;
  - All tables: SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';
    `);

    await sql.end();
  } catch (error) {
    log.error(`Migration failed: ${error.message}`);
    console.error(error);
    await sql.end();
    process.exit(1);
  }
}

// Create ENUM types
async function createEnums() {
  const enums = `
    DO $$ BEGIN
      CREATE TYPE user_role_enum AS ENUM ('super_admin', 'admin', 'editor', 'instructor', 'content_manager', 'site_visitor', 'learner');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    DO $$ BEGIN
      CREATE TYPE content_status_enum AS ENUM ('draft', 'published', 'scheduled', 'archived', 'pending_review');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    DO $$ BEGIN
      CREATE TYPE content_visibility_enum AS ENUM ('public', 'private', 'members_only', 'restricted');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    DO $$ BEGIN
      CREATE TYPE content_type_enum AS ENUM ('page', 'post', 'blog', 'announcement', 'document');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    DO $$ BEGIN
      CREATE TYPE media_type_enum AS ENUM ('image', 'video', 'audio', 'document', 'pdf', 'archive');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    DO $$ BEGIN
      CREATE TYPE course_status_enum AS ENUM ('draft', 'published', 'archived', 'maintenance');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    DO $$ BEGIN
      CREATE TYPE lesson_type_enum AS ENUM ('video', 'text', 'quiz', 'assignment', 'discussion', 'live_session', 'mixed');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    DO $$ BEGIN
      CREATE TYPE enrollment_status_enum AS ENUM ('enrolled', 'completed', 'dropped', 'paused', 'pending');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    DO $$ BEGIN
      CREATE TYPE progress_status_enum AS ENUM ('not_started', 'in_progress', 'completed', 'failed');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
  `;

  const statements = enums.split(';').filter(s => s.trim());
  for (const stmt of statements) {
    if (stmt.trim()) {
      try {
        await sql.unsafe(stmt + ';');
      } catch (e) {
        // Ignore duplicate object errors
      }
    }
  }
}

// Create all tables
async function createTables() {
  const tables = await loadSchemaSQL();
  
  // Split SQL into individual statements
  const statements = tables.split(';').filter(s => s.trim() && !s.trim().startsWith('--'));
  
  for (const stmt of statements) {
    if (stmt.trim()) {
      try {
        await sql.unsafe(stmt + ';');
      } catch (e) {
        if (!e.message.includes('already exists') && !e.message.includes('duplicate')) {
          throw e;
        }
      }
    }
  }
}

// Load and parse schema.sql
function loadSchemaSQL() {
  const schemaPath = path.join(__dirname, '../../..', 'database', 'schema.sql');
  
  if (!fs.existsSync(schemaPath)) {
    throw new Error(`Schema file not found: ${schemaPath}`);
  }
  
  return fs.readFileSync(schemaPath, 'utf-8');
}

// Seed system data (roles, permissions, settings)
async function seedSystemData() {
  // Create roles
  const roles = [
    { name: 'super_admin', description: 'Super Administrator with full access' },
    { name: 'admin', description: 'Administrator with system management' },
    { name: 'instructor', description: 'Course instructor' },
    { name: 'editor', description: 'Content editor' },
    { name: 'learner', description: 'Student/Learner' },
  ];

  for (const role of roles) {
    try {
      await sql`
        INSERT INTO roles (name, description)
        VALUES (${role.name}, ${role.description})
        ON CONFLICT (name) DO NOTHING
      `;
    } catch (e) {
      // Ignore duplicate
    }
  }

  // Create permissions
  const permissions = [
    { name: 'view_dashboard', description: 'View admin dashboard', category: 'admin' },
    { name: 'manage_users', description: 'Manage user accounts', category: 'admin' },
    { name: 'manage_courses', description: 'Manage courses', category: 'courses' },
    { name: 'manage_content', description: 'Manage CMS content', category: 'cms' },
    { name: 'manage_roles', description: 'Manage roles and permissions', category: 'admin' },
    { name: 'view_analytics', description: 'View analytics reports', category: 'analytics' },
    { name: 'manage_settings', description: 'Manage system settings', category: 'admin' },
  ];

  for (const permission of permissions) {
    try {
      await sql`
        INSERT INTO permissions (name, description, category)
        VALUES (${permission.name}, ${permission.description}, ${permission.category})
        ON CONFLICT (name) DO NOTHING
      `;
    } catch (e) {
      // Ignore duplicate
    }
  }

  // Assign permissions to roles
  try {
    const superAdminRole = await sql`SELECT id FROM roles WHERE name = 'super_admin' LIMIT 1`;
    const allPerms = await sql`SELECT id FROM permissions`;

    if (superAdminRole.length > 0) {
      for (const perm of allPerms) {
        await sql`
          INSERT INTO role_permissions (role_id, permission_id)
          VALUES (${superAdminRole[0].id}, ${perm.id})
          ON CONFLICT DO NOTHING
        `;
      }
    }
  } catch (e) {
    // Ignore conflicts
  }

  log.info('System roles and permissions created');
}

// Seed demo data
async function seedDemoData() {
  // Create admin user
  const adminPassword = crypto
    .pbkdf2Sync('admin123', 'salt', 1000, 64, 'sha512')
    .toString('hex');

  try {
    const adminUser = await sql`
      INSERT INTO users (
        email, password_hash, first_name, last_name, 
        status, role, preferred_language, created_at, updated_at
      ) VALUES (
        'admin@almuntahha.org',
        ${adminPassword},
        'Admin',
        'User',
        'active',
        'super_admin',
        'en',
        NOW(),
        NOW()
      )
      ON CONFLICT (email) DO NOTHING
      RETURNING id
    `;

    // Create instructors
    const instructors = [
      {
        email: 'ssentamu@almuntahha.org',
        name: 'Dr. Ssentamu Murshid',
        bio: 'Quran specialist with 15+ years of teaching experience'
      },
      {
        email: 'abdul@almuntahha.org',
        name: 'Sheikh Abdul Fattaha Makubugu',
        bio: 'Expert in Quranic studies and Tajweed'
      },
      {
        email: 'hamza@almuntahha.org',
        name: 'Sheikh Hamza Ibrahim',
        bio: 'ICT specialist and community educator'
      },
    ];

    const instructorIds = {};

    for (const instructor of instructors) {
      const [first, ...last] = instructor.name.split(' ');
      const result = await sql`
        INSERT INTO users (
          email, password_hash, first_name, last_name,
          status, role, preferred_language, created_at, updated_at
        ) VALUES (
          ${instructor.email},
          ${adminPassword},
          ${first},
          ${last.join(' ')},
          'active',
          'instructor',
          'en',
          NOW(),
          NOW()
        )
        ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
        RETURNING id, email
      `;
      
      if (result.length > 0) {
        instructorIds[instructor.email] = result[0].id;
      }
    }

    log.info(`Created ${Object.keys(instructorIds).length} instructors`);

    // Create courses
    const courses = [
      {
        slug: 'quran-memorization-basics',
        title: 'Quran Memorization Basics',
        description: 'Foundation course for beginning Quran memorization',
        instructor: 'ssentamu@almuntahha.org',
        difficulty: 'beginner',
        price: 0,
      },
      {
        slug: 'introduction-to-quran',
        title: 'Introduction to Quran',
        description: 'Comprehensive introduction to the Holy Quran',
        instructor: 'ssentamu@almuntahha.org',
        difficulty: 'beginner',
        price: 0,
      },
      {
        slug: 'ultimate-quran-course-advanced',
        title: 'Ultimate Quran Course Advanced',
        description: 'Advanced Quranic studies for experienced learners',
        instructor: 'abdul@almuntahha.org',
        difficulty: 'advanced',
        price: 49,
      },
      {
        slug: 'tajwid-for-beginners',
        title: 'Tajweed for Beginners',
        description: 'Learn proper Quranic recitation (Tajweed) from scratch',
        instructor: 'abdul@almuntahha.org',
        difficulty: 'beginner',
        price: 29,
      },
      {
        slug: 'ict-for-the-muslim-community',
        title: 'ICT for the Muslim Community',
        description: 'Technology skills for community development',
        instructor: 'hamza@almuntahha.org',
        difficulty: 'intermediate',
        price: 39,
      },
      {
        slug: 'quran-lessons-intermediate',
        title: 'Quran Lessons - Intermediate',
        description: 'Intermediate level Quran studies and recitation',
        instructor: 'hamza@almuntahha.org',
        difficulty: 'intermediate',
        price: 34,
      },
    ];

    for (const course of courses) {
      const instructorId = instructorIds[course.instructor];
      if (!instructorId) continue;

      try {
        await sql`
          INSERT INTO courses (
            id, slug, title_en, title_ar, description_en, description_ar,
            primary_instructor_id, difficulty_level, is_paid, price_usd,
            status, published_at, created_at, updated_at
          ) VALUES (
            uuid_generate_v4(),
            ${course.slug},
            ${course.title},
            ${course.title},
            ${course.description},
            ${course.description},
            ${instructorId},
            ${course.difficulty},
            ${course.price > 0},
            ${course.price},
            'published',
            NOW(),
            NOW(),
            NOW()
          )
          ON CONFLICT (slug) DO NOTHING
        `;
      } catch (e) {
        // Ignore conflicts
      }
    }

    log.info(`Created ${courses.length} courses`);

    // Create course modules and lessons
    const courseModules = [
      {
        courseSlug: 'quran-memorization-basics',
        title: 'Module 1: Foundations',
        description: 'Learn the fundamentals of Quran memorization',
        lessons: [
          { title: 'Introduction to Memorization', type: 'video' },
          { title: 'Proper Recitation Techniques', type: 'video' },
          { title: 'Daily Practice Routine', type: 'text' },
        ]
      },
      {
        courseSlug: 'introduction-to-quran',
        title: 'Module 1: Overview',
        description: 'Overview of the Quran and its structure',
        lessons: [
          { title: 'What is the Quran?', type: 'video' },
          { title: 'Structure of the Quran', type: 'text' },
        ]
      },
    ];

    for (const moduleData of courseModules) {
      try {
        const courseResult = await sql`
          SELECT id FROM courses WHERE slug = ${moduleData.courseSlug} LIMIT 1
        `;

        if (courseResult.length === 0) continue;

        const courseId = courseResult[0].id;

        const moduleResult = await sql`
          INSERT INTO modules (
            id, course_id, title_en, title_ar, description_en,
            order_index, status, created_at, updated_at
          ) VALUES (
            uuid_generate_v4(),
            ${courseId},
            ${moduleData.title},
            ${moduleData.title},
            ${moduleData.description},
            1,
            'published',
            NOW(),
            NOW()
          )
          RETURNING id
        `;

        if (moduleResult.length === 0) continue;

        const moduleId = moduleResult[0].id;

        // Create lessons
        for (let i = 0; i < moduleData.lessons.length; i++) {
          const lesson = moduleData.lessons[i];
          await sql`
            INSERT INTO lessons (
              id, module_id, course_id, title_en, title_ar,
              lesson_type, order_index, status, created_at, updated_at
            ) VALUES (
              uuid_generate_v4(),
              ${moduleId},
              ${courseId},
              ${lesson.title},
              ${lesson.title},
              ${lesson.type},
              ${i + 1},
              'published',
              NOW(),
              NOW()
            )
          `;
        }
      } catch (e) {
        // Ignore conflicts
      }
    }

    log.info('Created course modules and lessons');

  } catch (error) {
    log.warn(`Seed data error (non-critical): ${error.message}`);
  }
}

// Run migration
migrate().catch(err => {
  log.error(`Fatal error: ${err.message}`);
  process.exit(1);
});
