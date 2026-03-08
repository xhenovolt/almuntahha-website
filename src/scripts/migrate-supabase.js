/**
 * Migration Script: Create Missing Tables
 * This script runs the SQL migration to create all missing tables in Supabase
 * 
 * Usage: node src/scripts/migrate-supabase.js
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function runMigration() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Missing environment variables:');
    console.error('- NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? 'SET' : 'MISSING');
    console.error('- SUPABASE_SERVICE_ROLE_KEY:', serviceRoleKey ? 'SET' : 'MISSING');
    console.error('\nPlease ensure your .env.local file contains these variables.');
    process.exit(1);
  }
  
  // Create Supabase admin client
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
  
  console.log('🚀 Starting database migration...\n');
  
  // Read migration file
  const migrationPath = join(__dirname, '../../supabase/migrations/20260308_create_missing_tables.sql');
  const migrationSQL = readFileSync(migrationPath, 'utf-8');
  
  // Split SQL into statements
  const statements = migrationSQL
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));
  
  console.log(`📄 Found ${statements.length} SQL statements to execute\n`);
  
  let successCount = 0;
  let errorCount = 0;
  
  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i];
    const preview = statement.substring(0, 60).replace(/\n/g, ' ') + '...';
    
    try {
      const { error } = await supabase.rpc('exec_sql', { sql: statement + ';' });
      
      if (error) {
        // Check if it's a "already exists" type error which we can ignore
        if (error.message?.includes('already exists') || 
            error.message?.includes('duplicate key') ||
            error.message?.includes('ON CONFLICT DO NOTHING')) {
          console.log(`⏭️  [${i + 1}/${statements.length}] Skipped (already exists): ${preview}`);
          successCount++;
        } else {
          console.error(`❌ [${i + 1}/${statements.length}] Error: ${preview}`);
          console.error(`   ${error.message}\n`);
          errorCount++;
        }
      } else {
        console.log(`✅ [${i + 1}/${statements.length}] Success: ${preview}`);
        successCount++;
      }
    } catch (err) {
      // Try direct SQL execution if rpc doesn't work
      console.error(`❌ [${i + 1}/${statements.length}] Runtime error: ${preview}`);
      console.error(`   ${err.message}\n`);
      errorCount++;
    }
  }
  
  console.log('\n📊 Migration Summary:');
  console.log(`   ✅ Successful: ${successCount}`);
  console.log(`   ❌ Errors: ${errorCount}`);
  console.log(`   📝 Total: ${statements.length}`);
  
  if (errorCount > 0) {
    console.log('\n⚠️  Some statements failed. This may be expected if tables/columns already exist.');
    console.log('   Check the Supabase SQL Editor to manually run any failed statements.');
  }
  
  console.log('\n✨ Migration script completed!');
}

runMigration().catch(console.error);
