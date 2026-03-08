#!/usr/bin/env node

/**
 * Apply Database Migration via Supabase Client
 * Uses @supabase/supabase-js to execute migration SQL
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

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

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ Missing Supabase credentials in .env.local');
  console.error('   Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

if (SERVICE_ROLE_KEY.includes('YOUR_SERVICE_ROLE_KEY')) {
  console.error('❌ Service role key is still a placeholder');
  console.error('   Please update SUPABASE_SERVICE_ROLE_KEY in .env.local');
  console.error('\n📘 How to get your service role key:');
  console.error('   1. Go to https://supabase.com/dashboard/project/_/settings/api');
  console.error('   2. Copy the "service_role" secret key');
  console.error('   3. Update .env.local with the actual key');
  process.exit(1);
}

async function runMigration() {
  console.log('🚀 Starting database migration via Supabase...\n');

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

  // Create Supabase client with service role
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  console.log('🔌 Connected to Supabase');
  console.log(`   URL: ${SUPABASE_URL}\n`);

  // Split migration into individual statements
  const statements = migrationSQL
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  console.log(`📝 Executing ${statements.length} SQL statements...\n`);

  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i] + ';';
    
    // Skip comments
    if (statement.trim().startsWith('--')) {
      continue;
    }

    try {
      const { error } = await supabase.rpc('exec_sql', { sql: statement });
      
      if (error) {
        // Try direct execution if custom function doesn't exist
        const result = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
          method: 'POST',
          headers: {
            'apikey': SERVICE_ROLE_KEY,
            'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ sql: statement })
        });

        if (!result.ok) {
          console.error(`   ⚠️  Statement ${i + 1} might have failed`);
          console.error(`      ${statement.substring(0, 60)}...`);
          errorCount++;
        } else {
          successCount++;
        }
      } else {
        successCount++;
      }

      if ((i + 1) % 10 === 0) {
        console.log(`   Progress: ${i + 1}/${statements.length} statements`);
      }
    } catch (err) {
      console.error(`   ⚠️  Error on statement ${i + 1}:`, err.message);
      errorCount++;
    }
  }

  console.log(`\n✅ Migration execution complete`);
  console.log(`   Success: ${successCount} statements`);
  if (errorCount > 0) {
    console.log(`   ⚠️  Potential errors: ${errorCount} statements`);
  }

  // Verify tables were created
  console.log('\n🔍 Verifying tables...');
  const tablesToCheck = [
    'courses', 'modules', 'enrollments', 
    'lesson_progress', 'submissions', 'cms_content',
    'content_categories', 'settings', 'daily_work'
  ];

  let foundTables = [];
  for (const table of tablesToCheck) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(1);
      
      if (!error) {
        foundTables.push(table);
        console.log(`   ✓ ${table}`);
      } else {
        console.log(`   ✗ ${table} - ${error.message}`);
      }
    } catch (err) {
      console.log(`   ✗ ${table} - Error checking`);
    }
  }

  console.log(`\n📊 Found ${foundTables.length}/${tablesToCheck.length} tables\n`);

  if (foundTables.length < tablesToCheck.length) {
    console.log('⚠️  Some tables are missing. You may need to run the migration manually.');
    console.log('\n📘 Manual migration steps:');
    console.log('   1. Go to: https://supabase.com/dashboard/project/_/sql/new');
    console.log('   2. Copy the contents of: supabase/migrations/20260308_supabase_missing_tables.sql');
    console.log('   3. Paste into SQL Editor');
    console.log('   4. Click "Run"');
    console.log('');
  } else {
    console.log('🎉 All tables created successfully!\n');
    console.log('Next steps:');
    console.log('1. Start your dev server: npm run dev');
    console.log('2. Visit the LMS dashboards');
    console.log('3. Begin creating courses\n');
  }
}

// Run migration
runMigration().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
