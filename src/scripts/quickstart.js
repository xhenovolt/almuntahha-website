#!/usr/bin/env node

/**
 * QUICKSTART - Al-Muntahha CMS + LMS System
 * 
 * This script sets up everything needed to run the system
 */

const fs = require('fs');
const path = require('path');

console.log('\n🚀 Al-Muntahha CMS + LMS - Quick Start Setup\n');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

// Check for environment file
const envPath = path.join(__dirname, '../.env.local');
if (!fs.existsSync(envPath)) {
  console.log('❌ Missing .env.local file\n');
  console.log('Please create .env.local with:');
  console.log('   DATABASE_URL=postgresql://...');
  console.log('   CLOUDINARY_CLOUD_NAME=...');
  console.log('   CLOUDINARY_API_KEY=...');
  console.log('   CLOUDINARY_API_SECRET=...');
  console.log('   NODE_ENV=development\n');
  process.exit(1);
}

console.log('✓ Environment file found\n');

console.log('Next steps:\n');
console.log('1. npm run migrate:up      # Create database tables');
console.log('2. npm run seed            # Seed demo data');
console.log('3. npm run dev             # Start development server\n');

console.log('After setup, you can log in with:');
console.log('  Email: superadmin@almuntahha.org');
console.log('  Password: SuperAdmin123!\n');

console.log('📚 Documentation: Check IMPLEMENTATION_GUIDE.md for details\n');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
