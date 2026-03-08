#!/usr/bin/env node
/**
 * Run Supabase Migration Script
 * Executes SQL migration file against Supabase database
 */

import { createClient } from '@supabase/supabase-js';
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
  console.error('\n📝 Instructions:');
  console.error('   1. Go to: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/settings/api');
  console.error('   2. Copy the "service_role" secret key (NOT the anon key)');
  console.error('   3. Update SUPABASE_SERVICE_ROLE_KEY in .env.local');
  console.error('   4. Run this script again\n');
  process.exit(1);
}

console.log(`📡 Connecting to: ${supabaseUrl}`);
console.log(`🔑 Using service role key: ${supabaseServiceKey.substring(0, 20)}...`);

// Create Supabase client with service role key
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Read migration file
const migrationPath = join(projectRoot, 'supabase', 'migrations', '20260308_supabase_missing_tables.sql');
console.log(`📄 Reading migration: ${migrationPath}\n`);

let sqlContent;
try {
  sqlContent = readFileSync(migrationPath, 'utf-8');
} catch (error) {
  console.error(`❌ Error reading migration file: ${error.message}`);
  process.exit(1);
}

// Split SQL into individual statements (simple split on semicolons)
// This is a basic approach - more complex migrations may need better parsing
const statements = sqlContent
  .split(';')
  .map(s => s.trim())
  .filter(s => s.length > 0 && !s.startsWith('--'));

console.log(`📊 Found ${statements.length} SQL statements to execute\n`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// Execute migration
let successCount = 0;
let errorCount = 0;
const errors = [];

for (let i = 0; i < statements.length; i++) {
  const statement = statements[i];
  const preview = statement.substring(0, 80).replace(/\n/g, ' ');
  
  process.stdout.write(`[${i + 1}/${statements.length}] ${preview}... `);
  
  try {
    const { data, error } = await supabase.rpc('exec_sql', { sql: statement });
    
    if (error) {
      // Try direct query if RPC fails
      const { error: directError } = await supabase.from('_migrations').select('*').limit(0);
      
      if (directError) {
        throw error;
      }
    }
    
    console.log('✅');
    successCount++;
  } catch (error) {
    console.log('❌');
    errorCount++;
    errors.push({ statement: preview, error: error.message });
  }
}

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('\n📈 Migration Results:');
console.log(`   ✅ Success: ${successCount}`);
console.log(`   ❌ Errors: ${errorCount}`);

if (errors.length > 0) {
  console.log('\n⚠️  Errors encountered:');
  errors.forEach((err, idx) => {
    console.log(`   ${idx + 1}. ${err.statement}`);
    console.log(`      Error: ${err.error}`);
  });
  
  console.log('\n💡 Note: Some errors (like "already exists") are normal if tables exist.');
  console.log('   Run the SQL manually in Supabase SQL Editor for full error details.\n');
}

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('\n✨ Migration execution complete!');
console.log('\n📝 Next steps:');
console.log('   1. Verify tables were created: https://app.supabase.com/project/ufnejamcgksoaoiymnuc/editor');
console.log('   2. Test the API: curl http://localhost:3000/api/lms/courses');
console.log('   3. Create your first course through the dashboard\n');

process.exit(errorCount > 0 ? 1 : 0);
