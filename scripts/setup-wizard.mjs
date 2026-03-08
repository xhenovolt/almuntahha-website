#!/usr/bin/env node
/**
 * Quick Setup Helper for Al-Muntahha LMS
 * Interactive script to guide through setup process
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync, writeFileSync } from 'fs';
import readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

dotenv.config({ path: join(projectRoot, '.env.local') });

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (query) => new Promise((resolve) => rl.question(query, resolve));

console.clear();
console.log('╔════════════════════════════════════════════════════════════════════╗');
console.log('║                                                                    ║');
console.log('║          🕌  Al-Muntahha LMS - Setup Assistant  🕌                ║');
console.log('║                                                                    ║');
console.log('╚════════════════════════════════════════════════════════════════════╝');
console.log('\n');

const checkServiceKey = () => {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return key && !key.includes('YOUR_SERVICE_ROLE_KEY') && key.length > 50;
};

const checkTables = async (supabase) => {
  const tables = ['courses', 'enrollments', 'submissions', 'cms_content'];
  const missing = [];
  
  for (const table of tables) {
    try {
      const { error } = await supabase.from(table).select('count', { count: 'exact', head: true });
      if (error && error.message.includes('does not exist')) {
        missing.push(table);
      }
    } catch (e) {
      missing.push(table);
    }
  }
  
  return missing;
};

async function main() {
  console.log('📋 Checking current configuration...\n');
  
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
  
  // Step 1: Verify basic config
  if (!supabaseUrl || !anonKey) {
    console.log('❌ ERROR: Basic Supabase configuration missing!\n');
    console.log('Your .env.local should have:');
    console.log('NEXT_PUBLIC_SUPABASE_URL=https://ufnejamcgksoaoiymnuc.supabase.co');
    console.log('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=your-anon-key\n');
    process.exit(1);
  }
  
  console.log('✅ Supabase URL configured');
  console.log('✅ Anon key configured\n');
  
  // Step 2: Check service role key
  console.log('═══════════════════════════════════════════════════════════════════\n');
  console.log('🔑 Step 1: Service Role Key Setup\n');
  
  if (!checkServiceKey()) {
    console.log('⚠️  Your SUPABASE_SERVICE_ROLE_KEY is not configured.\n');
    console.log('This key is required for admin operations (creating courses, managing users, etc.)\n');
    console.log('📝 To get your service role key:');
    console.log('   1. Open: \x1b[36mhttps://app.supabase.com/project/ufnejamcgksoaoiymnuc/settings/api\x1b[0m');
    console.log('   2. Scroll to "Project API keys"');
    console.log('   3. Find "service_role" and click the 👁️  icon to reveal');
    console.log('   4. Copy the entire key\n');
    
    const answer = await question('Do you have your service role key ready? (y/n): ');
    
    if (answer.toLowerCase() === 'y') {
      const serviceKey = await question('\nPaste your service role key here: ');
      
      if (serviceKey && serviceKey.length > 50 && serviceKey.startsWith('eyJ')) {
        // Update .env.local
        const envPath = join(projectRoot, '.env.local');
        let envContent = readFileSync(envPath, 'utf-8');
        envContent = envContent.replace(
          /SUPABASE_SERVICE_ROLE_KEY=.*/,
          `SUPABASE_SERVICE_ROLE_KEY=${serviceKey}`
        );
        writeFileSync(envPath, envContent);
        
        console.log('\n✅ Service role key saved to .env.local\n');
        
        // Reload env
        process.env.SUPABASE_SERVICE_ROLE_KEY = serviceKey;
      } else {
        console.log('\n❌ Invalid key format. Please try again.\n');
        process.exit(1);
      }
    } else {
      console.log('\n⏸️  Setup paused. Get your service role key and run this script again.\n');
      process.exit(0);
    }
  } else {
    console.log('✅ Service role key is configured\n');
  }
  
  // Step 3: Check database tables
  console.log('═══════════════════════════════════════════════════════════════════\n');
  console.log('📊 Step 2: Database Tables Check\n');
  
  const supabase = createClient(supabaseUrl, anonKey);
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseAdmin = createClient(supabaseUrl, serviceKey);
  
  console.log('Checking for required tables...\n');
  
  const missingTables = await checkTables(supabaseAdmin);
  
  if (missingTables.length > 0) {
    console.log(`⚠️  Missing ${missingTables.length} tables: ${missingTables.join(', ')}\n`);
    console.log('You need to run the database migration to create these tables.\n');
    console.log('📝 To run migration:');
    console.log('   1. Open: \x1b[36mhttps://app.supabase.com/project/ufnejamcgksoaoiymnuc/sql/new\x1b[0m');
    console.log('   2. Open file: \x1b[33msupabase/migrations/20260308_supabase_missing_tables.sql\x1b[0m');
    console.log('   3. Copy all contents (Ctrl+A, Ctrl+C)');
    console.log('   4. Paste into Supabase SQL Editor');
    console.log('   5. Click the green "Run" button');
    console.log('   6. Wait 10-30 seconds for completion\n');
    
    const runMigration = await question('Have you run the migration? (y/n): ');
    
    if (runMigration.toLowerCase() === 'y') {
      console.log('\n⏳ Rechecking tables...\n');
      const stillMissing = await checkTables(supabaseAdmin);
      
      if (stillMissing.length > 0) {
        console.log(`⚠️  Still missing: ${stillMissing.join(', ')}`);
        console.log('Please ensure the migration completed successfully.\n');
        process.exit(1);
      } else {
        console.log('✅ All required tables now exist!\n');
      }
    } else {
      console.log('\n⏸️  Setup paused. Run the migration and restart this script.\n');
      process.exit(0);
    }
  } else {
    console.log('✅ All required tables exist\n');
  }
  
  // Step 4: Final checks
  console.log('═══════════════════════════════════════════════════════════════════\n');
  console.log('🎉 Setup Complete!\n');
  console.log('Your Al-Muntahha LMS is now configured.\n');
  console.log('🚀 Next Steps:\n');
  console.log('   1. Start the development server:');
  console.log('      \x1b[32mnpm run dev\x1b[0m\n');
  console.log('   2. Create your admin account:');
  console.log('      \x1b[36mhttp://localhost:3000/auth/register\x1b[0m\n');
  console.log('   3. Update your role to super_admin in Supabase:');
  console.log('      - Go to Table Editor → users table');
  console.log('      - Find your user and set role = \'super_admin\'\n');
  console.log('   4. Access the dashboard:');
  console.log('      \x1b[36mhttp://localhost:3000/lms/dashboard\x1b[0m\n');
  console.log('═══════════════════════════════════════════════════════════════════\n');
  
  rl.close();
  process.exit(0);
}

main().catch((error) => {
  console.error('\n❌ Error:', error.message);
  rl.close();
  process.exit(1);
});
