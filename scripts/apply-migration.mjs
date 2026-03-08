#!/usr/bin/env node

/**
 * Apply Database Migration
 * Applies the Supabase missing tables migration via the REST API
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import postgres from 'postgres';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env.local
const envPath = join(__dirname, '../.env.local');
try {
  const envContent = readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  });
} catch (err) {
  console.error('⚠️  Could not load .env.local:', err.message);
}

const DATABASE_URL = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ No database URL found in .env.local');
  console.error('   Expected: SUPABASE_DATABASE_URL or DATABASE_URL');
  process.exit(1);
}

async function runMigration() {
  console.log('🚀 Starting database migration...\n');

  // Read migration file
  const migrationPath = join(__dirname, '../supabase/migrations/20260308_supabase_missing_tables.sql');
  let migrationSQL;
  
  try {
    migrationSQL = readFileSync(migrationPath, 'utf8');
    console.log('✅ Loaded migration file');
    console.log(`   File: ${migrationPath}`);
    console.log(`   Size: ${(migrationSQL.length / 1024).toFixed(2)} KB\n`);
  } catch (err) {
    console.error('❌ Could not read migration file:', err.message);
    process.exit(1);
  }

  // Connect to database
  const sql = postgres(DATABASE_URL, {
    max: 1,
    ssl: 'require'
  });

  try {
    console.log('🔌 Connecting to database...');
    
    // Test connection
    await sql`SELECT current_database()`;
    console.log('✅ Connected to database\n');

    console.log('📝 Applying migration...');
    console.log('   This may take a moment...\n');

    // Execute migration
    await sql.unsafe(migrationSQL);

    console.log('✅ Migration applied successfully!\n');

    // Verify tables were created
    console.log('🔍 Verifying tables...');
    const { rows } = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_name IN (
          'courses', 'modules', 'enrollments', 
          'lesson_progress', 'submissions', 'cms_content',
          'content_categories', 'settings', 'daily_work'
        )
      ORDER BY table_name
    `;

    console.log(`\n✅ Found ${rows.length} tables:`);
    rows.forEach(row => {
      console.log(`   ✓ ${row.table_name}`);
    });

    console.log('\n🎉 Migration complete!\n');
    console.log('Next steps:');
    console.log('1. Start your dev server: npm run dev');
    console.log('2. Visit the LMS dashboards');
    console.log('3. Begin creating courses\n');

  } catch (err) {
    console.error('\n❌ Migration failed:', err.message);
    console.error('\nDetails:', err);
    process.exit(1);
  } finally {
    await sql.end();
  }
}

// Run migration
runMigration().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
