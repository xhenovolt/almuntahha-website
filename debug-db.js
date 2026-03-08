#!/usr/bin/env node

/**
 * Database Connection Debug Script
 * Tests different connection methods to Neon
 */

import postgres from 'postgres';

const DB_URL = process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_r54DEeBGKWSc@ep-royal-tree-ahwtoiaj-pooler.c-3.us-east-1.aws.neon.tech/muntaha?sslmode=require&channel_binding=require';

console.log('🔍 Testing Neon Database Connection\n');
console.log('Database URL:', DB_URL.replace(/password:[^@]*/, 'password:***'));

// Test 1: Default settings
async function testDefault() {
  console.log('\n📋 Test 1: Default postgres.js settings');
  try {
    const sql = postgres(DB_URL);
    console.log('⏳ Attempting connection...');
    const result = await sql`SELECT COUNT(*) as count FROM users`;
    console.log('✅ Success! Users in database:', result[0].count);
    await sql.end();
  } catch (err) {
    console.error('❌ Failed:', err.message);
  }
}

// Test 2: Minimal settings
async function testMinimal() {
  console.log('\n📋 Test 2: Minimal settings');
  try {
    const sql = postgres(DB_URL, {
      connect_timeout: 5,
      statement_timeout: 10000,
    });
    console.log('⏳ Attempting connection...');
    const result = await sql`SELECT COUNT(*) as count FROM users`;
    console.log('✅ Success! Users in database:', result[0].count);
    await sql.end();
  } catch (err) {
    console.error('❌ Failed:', err.message);
  }
}

// Test 3: No SSL
async function testNoSSL() {
  console.log('\n📋 Test 3: Without SSL');
  try {
    const urlNoSSL = DB_URL.replace('?sslmode=require&channel_binding=require', '');
    const sql = postgres(urlNoSSL, {
      ssl: false,
      connect_timeout: 5,
    });
    console.log('⏳ Attempting connection...');
    const result = await sql`SELECT COUNT(*) as count FROM users`;
    console.log('✅ Success! Users in database:', result[0].count);
    await sql.end();
  } catch (err) {
    console.error('❌ Failed:', err.message);
  }
}

// Test 4: No prepared statements
async function testNoPrepare() {
  console.log('\n📋 Test 4: Without prepared statements');
  try {
    const sql = postgres(DB_URL, {
      no_prepare: true,
      connect_timeout: 5,
      statement_timeout: 10000,
    });
    console.log('⏳ Attempting connection...');
    const result = await sql`SELECT COUNT(*) as count FROM users`;
    console.log('✅ Success! Users in database:', result[0].count);
    await sql.end();
  } catch (err) {
    console.error('❌ Failed:', err.message);
  }
}

// Test 5: Transform mode disabled
async function testTransform() {
  console.log('\n📋 Test 5: With transform disabled');
  try {
    const sql = postgres(DB_URL, {
      transform: { undefined: null },
      connect_timeout: 5,
      statement_timeout: 10000,
    });
    console.log('⏳ Attempting connection...');
    const result = await sql`SELECT COUNT(*) as count FROM users`;
    console.log('✅ Success! Users in database:', result[0].count);
    await sql.end();
  } catch (err) {
    console.error('❌ Failed:', err.message);
  }
}

// Run all tests
async function runTests() {
  await testDefault();
  await testMinimal();
  await testNoSSL();
  await testNoPrepare();
  await testTransform();
  
  console.log('\n✅ Debug testing complete!\n');
}

runTests().catch(console.error);
