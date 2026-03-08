// Test script for database connection
import 'dotenv/config';
import postgres from 'postgres';

let connectionString = process.env.DATABASE_URL;

console.log('DATABASE_URL exists:', !!connectionString);
console.log('URL starts with:', connectionString?.substring(0, 50));

if (!connectionString) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

// Remove channel_binding parameter if present
const url = new URL(connectionString);
url.searchParams.delete('channel_binding');
connectionString = url.toString();

console.log('Cleaned URL:', connectionString.substring(0, 80) + '...');

const sql = postgres(connectionString, {
  max: 5,
  idle_timeout: 60,
  connect_timeout: 60,
  prepare: false  // Important for Neon pooler
});

async function test() {
  try {
    console.log('Attempting connection...');
    const result = await sql`SELECT id, title_en, status FROM courses LIMIT 3`;
    console.log('Courses:', JSON.stringify(result, null, 2));
    
    const usersResult = await sql`SELECT id, email, role FROM users LIMIT 3`;
    console.log('Users:', JSON.stringify(usersResult, null, 2));
    
    await sql.end();
    console.log('Database connection successful!');
  } catch (error) {
    console.error('Database error:', error);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    await sql.end();
    process.exit(1);
  }
}

test();
