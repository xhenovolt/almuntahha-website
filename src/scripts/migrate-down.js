#!/usr/bin/env node

/**
 * DATABASE MIGRATION: DOWN
 * Drops all CMS + LMS tables for Al-Muntahha
 * 
 * Usage: npm run migrate:down
 * 
 * WARNING: This will DELETE all data!
 * Use only in development or for testing.
 */

const { Pool } = require('postgres');
require('dotenv').config({ path: '.env.local' });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const dropSQL = `
-- Drop all tables in reverse dependency order
DROP TABLE IF EXISTS quiz_responses CASCADE;
DROP TABLE IF EXISTS quiz_attempts CASCADE;
DROP TABLE IF EXISTS quiz_question_options CASCADE;
DROP TABLE IF EXISTS quiz_questions CASCADE;
DROP TABLE IF EXISTS quizzes CASCADE;
DROP TABLE IF EXISTS assignment_submissions CASCADE;
DROP TABLE IF EXISTS assignments CASCADE;
DROP TABLE IF EXISTS certificates CASCADE;
DROP TABLE IF EXISTS lesson_progress CASCADE;
DROP TABLE IF EXISTS enrollments CASCADE;
DROP TABLE IF EXISTS lesson_attachments CASCADE;
DROP TABLE IF EXISTS lesson_media CASCADE;
DROP TABLE IF EXISTS lessons CASCADE;
DROP TABLE IF EXISTS course_modules CASCADE;
DROP TABLE IF EXISTS courses CASCADE;
DROP TABLE IF EXISTS course_categories CASCADE;
DROP TABLE IF EXISTS page_revisions CASCADE;
DROP TABLE IF EXISTS translations CASCADE;
DROP TABLE IF EXISTS navigation_items CASCADE;
DROP TABLE IF EXISTS navigation_menus CASCADE;
DROP TABLE IF EXISTS cms_media CASCADE;
DROP TABLE IF EXISTS cms_sections CASCADE;
DROP TABLE IF EXISTS cms_pages CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS user_roles CASCADE;
DROP TABLE IF EXISTS role_permissions CASCADE;
DROP TABLE IF EXISTS permissions CASCADE;
DROP TABLE IF EXISTS roles CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS settings CASCADE;
`;

async function runMigrationDown() {
  const client = await pool.connect();
  try {
    console.log('⚠️  WARNING: This will delete ALL data from the database!');
    console.log('');
    
    // Ask for confirmation
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    rl.question('Type "DELETE ALL DATA" to confirm: ', async (answer) => {
      if (answer !== 'DELETE ALL DATA') {
        console.log('❌ Cancelled. No data was deleted.');
        rl.close();
        await pool.end();
        process.exit(0);
      }
      
      rl.close();
      
      try {
        await client.query('BEGIN');
        
        const statements = dropSQL.split(';').filter(stmt => stmt.trim());
        for (let i = 0; i < statements.length; i++) {
          const stmt = statements[i].trim();
          if (!stmt) continue;
          
          try {
            await client.query(stmt);
            console.log(`✓ Dropped ${i + 1}/${statements.length}`);
          } catch (err) {
            console.error(`Error at statement ${i + 1}:`, err.message);
          }
        }
        
        await client.query('COMMIT');
        console.log('\n✅ Migration down completed successfully!');
        console.log('All tables have been dropped.');
        
      } catch (err) {
        await client.query('ROLLBACK');
        console.error('❌ Migration failed:', err.message);
        process.exit(1);
      } finally {
        client.release();
        await pool.end();
      }
    });
    
  } catch (err) {
    console.error('Unexpected error:', err);
    process.exit(1);
  }
}

// Run migration
runMigrationDown().catch(err => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
