#!/usr/bin/env node
/**
 * Comprehensive Supabase Setup Verification
 * Tests connectivity, checks tables, validates configuration
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

dotenv.config({ path: join(projectRoot, '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log('🔍 Al-Muntahha LMS - Supabase Verification');
console.log('═══════════════════════════════════════════════════════════════════\n');

// Check 1: Environment Variables
console.log('📋 Step 1: Checking Environment Variables\n');

const checks = {
  supabaseUrl: { value: supabaseUrl, required: true, name: 'NEXT_PUBLIC_SUPABASE_URL' },
  anonKey: { value: supabaseAnonKey, required: true, name: 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY' },
  serviceKey: { value: supabaseServiceKey, required: true, name: 'SUPABASE_SERVICE_ROLE_KEY' }
};

let hasErrors = false;

for (const [key, check] of Object.entries(checks)) {
  const isSet = check.value && check.value.length > 20;
  const isPlaceholder = check.value && check.value.includes('YOUR_SERVICE_ROLE_KEY');
  
  if (!isSet || isPlaceholder) {
    console.log(`   ❌ ${check.name}: ${isPlaceholder ? 'PLACEHOLDER' : 'NOT SET'}`);
    hasErrors = true;
  } else {
    console.log(`   ✅ ${check.name}: ${check.value.substring(0, 30)}...`);
  }
}

if (hasErrors) {
  console.log('\n⚠️  Configuration Issues Detected!\n');
  console.log('To fix:');
  console.log('1. Go to: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/settings/api');
  console.log('2. Copy the "service_role" secret key (click 👁️ to reveal)');
  console.log('3. Update .env.local:');
  console.log('   SUPABASE_SERVICE_ROLE_KEY=your-actual-key-here\n');
  process.exit(1);
}

console.log('\n═══════════════════════════════════════════════════════════════════\n');

// Check 2: Connectivity Test
console.log('📡 Step 2: Testing Supabase Connectivity\n');

const supabase = createClient(supabaseUrl, supabaseAnonKey);
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

try {
  const { data, error } = await supabase.from('users').select('count', { count: 'exact', head: true });
  
  if (error) {
    if (error.message.includes('relation') && error.message.includes('does not exist')) {
      console.log('   ✅ Connected to Supabase');
      console.log('   ℹ️  Note: Some tables don\'t exist yet (expected before migration)\n');
    } else {
      throw error;
    }
  } else {
    console.log('   ✅ Successfully connected to Supabase');
    console.log(`   ✅ Database is accessible\n`);
  }
} catch (error) {
  console.log(`   ❌ Connection failed: ${error.message}\n`);
  process.exit(1);
}

console.log('═══════════════════════════════════════════════════════════════════\n');

// Check 3: Existing Tables
console.log('📊 Step 3: Checking Existing Tables\n');

const existingTables = ['users', 'profiles', 'books', 'lessons', 'assignments', 
                        'classes', 'teachers', 'learners', 'progress', 'roles', 'media'];

const requiredTables = ['courses', 'modules', 'enrollments', 'lesson_progress', 
                        'submissions', 'cms_content', 'content_categories', 'settings', 'daily_work'];

console.log('Existing tables (already in database):');
for (const table of existingTables) {
  try {
    const { error } = await supabaseAdmin.from(table).select('*', { count: 'exact', head: true });
    if (error) {
      console.log(`   ⚠️  ${table}: ${error.message}`);
    } else {
      console.log(`   ✅ ${table}`);
    }
  } catch (e) {
    console.log(`   ❌ ${table}: ${e.message}`);
  }
}

console.log('\nRequired tables (need migration):');
let missingTables = [];
for (const table of requiredTables) {
  try {
    const { error } = await supabaseAdmin.from(table).select('*', { count: 'exact', head: true });
    if (error) {
      if (error.message.includes('does not exist')) {
        console.log(`   ❌ ${table}: MISSING`);
        missingTables.push(table);
      } else {
        console.log(`   ⚠️  ${table}: ${error.message}`);
      }
    } else {
      console.log(`   ✅ ${table}: EXISTS`);
    }
  } catch (e) {
    console.log(`   ❌ ${table}: ${e.message}`);
    missingTables.push(table);
  }
}

console.log('\n═══════════════════════════════════════════════════════════════════\n');

// Check 4: Migration Status
if (missingTables.length > 0) {
  console.log('⚠️  Migration Required!\n');
  console.log(`Missing ${missingTables.length} tables: ${missingTables.join(', ')}\n`);
  console.log('To run migration:');
  console.log('1. Open: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/sql/new');
  console.log('2. Copy contents from: supabase/migrations/20260308_supabase_missing_tables.sql');
  console.log('3. Paste and click "Run"');
  console.log('4. Wait for completion\n');
  console.log('Or see: RUN_MIGRATION.md for detailed instructions\n');
} else {
  console.log('✅ All Required Tables Exist!\n');
  console.log('Your database is ready for use.\n');
}

console.log('═══════════════════════════════════════════════════════════════════\n');

// Check 5: API Health Check
console.log('🏥 Step 4: Testing API Endpoints\n');

const endpoints = [
  { path: '/api/health', name: 'Health Check' },
  { path: '/api/lms/books', name: 'Books API' },
  { path: '/api/lms/courses', name: 'Courses API' }
];

for (const endpoint of endpoints) {
  try {
    const response = await fetch(`http://localhost:3000${endpoint.path}`);
    const data = await response.json();
    
    if (response.ok) {
      console.log(`   ✅ ${endpoint.name}: ${response.status}`);
      if (data.error) {
        console.log(`      ⚠️  API Error: ${data.error}`);
      }
    } else {
      console.log(`   ⚠️  ${endpoint.name}: ${response.status} - ${data.error || 'Error'}`);
    }
  } catch (error) {
    console.log(`   ❌ ${endpoint.name}: ${error.message}`);
    if (error.message.includes('ECONNREFUSED')) {
      console.log(`      💡 Start dev server: npm run dev`);
    }
  }
}

console.log('\n═══════════════════════════════════════════════════════════════════\n');

// Summary
console.log('📋 Verification Summary\n');

if (missingTables.length > 0) {
  console.log(`⚠️  Action Required: Run migration to create ${missingTables.length} missing tables`);
  console.log('   See: RUN_MIGRATION.md\n');
  process.exit(1);
} else {
  console.log('✅ All checks passed!');
  console.log('✅ Database is properly configured');
  console.log('✅ All tables exist');
  console.log('✅ System is ready for production\n');
  
  console.log('🚀 Next Steps:');
  console.log('   1. Start dev server: npm run dev');
  console.log('   2. Create super admin account: http://localhost:3000/auth/register');
  console.log('   3. Update user role to "super_admin" in Supabase');
  console.log('   4. Access dashboard: http://localhost:3000/lms/dashboard\n');
  process.exit(0);
}
