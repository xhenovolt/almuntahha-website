import postgres from 'postgres';

// Create a single SQL client instance
let sql = null;

if (!global.sql) {
  global.sql = postgres(process.env.DATABASE_URL, {
    ssl: 'require',
    max: 20,
    idle_timeout: 30,
    connect_timeout: 10,
    statement_timeout: 25000, // 25 seconds for statements
    query_timeout: 25000, // 25 seconds for queries
  });
}

sql = global.sql;

export default sql;

/**
 * Execute a query against the database
 * @param {string} query - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise<Array>} Query results
 */
export async function query(sqlQuery, params = []) {
  try {
    return await sql(sqlQuery, params);
  } catch (error) {
    console.error('Database query error:', error);
    throw new Error(`Database error: ${error.message}`);
  }
}

/**
 * Execute a single row query
 * @param {string} query - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise<Object>} Single row result
 */
export async function queryOne(sqlQuery, params = []) {
  const results = await query(sqlQuery, params);
  return results.length > 0 ? results[0] : null;
}

/**
 * Close database connection
 */
export async function closeConnection() {
  if (global.sql) {
    await global.sql.end();
    global.sql = null;
  }
}
