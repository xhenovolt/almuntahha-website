#!/usr/bin/env node
/**
 * Run Supabase Migration using REST API
 * Executes SQL migration file via Supabase's REST API
 */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

// Load environment variables
dotenv.config({ path: join(projectRoot, '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log('🔧 Supabase Migration Runner');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// Validate environment
if (!supabaseUrl) {
  console.error('❌ Error: NEXT_PUBLIC_SUPABASE_URL not found in .env.local');
  process.exit(1);
}

if (!supabaseServiceKey || supabaseServiceKey.includes('YOUR_SERVICE_ROLE_KEY')) {
  console.error('❌ Error: Valid SUPABASE_SERVICE_ROLE_KEY not found in .env.local');
  console.error('\n📝 Instructions to get your service role key:');
  console.error('   1. Go to: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/settings/api');
  console.error('   2. Scroll to "Project API keys"');
  console.error('   3. Copy the "service_role" secret key (click the eye icon to reveal)');
  console.error('   4. Update .env.local:');
  console.error('      SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...your-key-here');
  console.error('   5. Run this script again: node scripts/run-migration-api.mjs\n');
  process.exit(1);
}

console.log(`📡 Supabase URL: ${supabaseUrl}`);
console.log(`🔑 Service key: ${supabaseServiceKey.substring(0, 30)}...`);

// Read migration file
const migrationPath = join(projectRoot, 'supabase', 'migrations', '20260308_supabase_missing_tables.sql');
console.log(`📄 Migration file: ${migrationPath}\n`);

let sqlContent;
try {
  sqlContent = readFileSync(migrationPath, 'utf-8');
} catch (error) {
  console.error(`❌ Error reading migration file: ${error.message}`);
  process.exit(1);
}

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
console.log('⚙️  Executing migration via Supabase REST API...\n');

// Execute SQL via Supabase REST API
const executeSQL = async (sql) => {
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': supabaseServiceKey,
      'Authorization': `Bearer ${supabaseServiceKey}`
    },
    body: JSON.stringify({ query: sql })
  });

  return response;
};

// Alternative: Direct query execution
const executeDirectSQL = async (sql) => {
  // Supabase PostgREST doesn't have a built-in SQL execution endpoint
  // We need to use psql or Supabase Management API
  console.log('⚠️  Direct SQL execution via REST API is not available.');
  console.log('    Using alternative method: Creating tables via Supabase client...\n');
  return null;
};

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
console.log('⚠️  Unable to run migration automatically\n');
console.log('The Supabase JavaScript client and REST API do not support raw SQL execution.');
console.log('You need to run the migration manually through one of these methods:\n');
console.log('📋 Method 1: Supabase Dashboard (Recommended)');
console.log('   1. Open: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/sql/new');
console.log('   2. Copy the contents of: supabase/migrations/20260308_supabase_missing_tables.sql');
console.log('   3. Paste into the SQL Editor');
console.log('   4. Click "Run" button\n');
console.log('📋 Method 2: psql Command Line');
console.log('   1. Get your database password from: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/settings/database');
console.log('   2. Add to .env.local: SUPABASE_DB_PASSWORD=your-password');
console.log('   3. Run: ./scripts/run-migration.sh\n');
console.log('📋 Method 3: Manual Table Creation');
console.log('   The migration creates these tables:');
console.log('   • courses, modules, enrollments');
console.log('   • lesson_progress, submissions');
console.log('   • cms_content, content_categories');
console.log('   • settings, daily_work\n');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

process.exit(1);
