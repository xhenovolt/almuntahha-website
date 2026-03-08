import postgres from 'postgres';

/**
 * Database Connection using postgres.js
 * Uses DATABASE_URL for direct PostgreSQL connections
 * Supports template literal queries: sql`SELECT * FROM users WHERE id = ${id}`
 */

// Get connection string and clean it up for postgres.js
let connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.warn('WARNING: DATABASE_URL is not set. Database queries will fail.');
}

// Remove channel_binding parameter if present (not supported by postgres.js)
if (connectionString) {
  const url = new URL(connectionString);
  url.searchParams.delete('channel_binding');
  connectionString = url.toString();
}

// Parse connection options for Neon
const sql = connectionString ? postgres(connectionString, {
  max: 5,                     // Maximum connections in pool
  idle_timeout: 60,           // Close idle connections after 60 seconds
  connect_timeout: 60,        // Connection timeout (increased for Neon)
  prepare: false,             // Disable prepared statements for Neon pooler
  connection: {
    application_name: 'almuntahha-lms'
  },
  transform: {
    undefined: null           // Transform undefined to null
  },
  onnotice: () => {}          // Suppress notices
}) : {
  // Fallback that throws clear error
  async query() {
    throw new Error('Database not configured: DATABASE_URL is missing');
  }
};

export default sql;

// Helper function to close all connections (for graceful shutdown)
export async function closeDatabase() {
  if (sql && sql.end) {
    await sql.end();
  }
}
