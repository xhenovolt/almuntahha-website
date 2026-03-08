/**
 * Database Query Helper with Retry Logic
 * Provides retry mechanism for unreliable network connections
 */

import sql from './db.js';
import { getFallbackCourses, getFallbackCourseBySlug, getFallbackUser } from './db-fallback.js';

/**
 * Execute a database query with automatic retry logic
 * Falls back to mock data if all retries fail
 * @param {Function} queryFn - Async function that executes the query
 * @param {Object} options - Retry options
 * @returns {Promise} Query result
 */
export async function queryWithRetry(queryFn, options = {}) {
  const {
    maxRetries = 2,
    initialDelay = 500,
    maxDelay = 2000,
    timeout = 10000,
    fallbackFn = null,
  } = options;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // Execute with timeout
      const result = await Promise.race([
        queryFn(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Query timeout')), timeout)
        ),
      ]);
      return result;
    } catch (error) {
      lastError = error;
      console.log(`[DB Query] Failed (attempt ${attempt + 1}/${maxRetries + 1}):`, error.message);

      // Don't retry on validation errors
      if (error.message?.includes('validation') || error.code === '23514') {
        throw error;
      }

      // Calculate exponential backoff delay
      if (attempt < maxRetries) {
        const delay = Math.min(
          initialDelay * Math.pow(2, attempt),
          maxDelay
        );
        console.log(`[DB Query] Retrying in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  // All retries exhausted - try fallback
  console.log(`[DB Query] All retries exhausted, attempting fallback...`);
  
  if (fallbackFn) {
    try {
      const fallbackResult = fallbackFn();
      console.log(`[DB Query] ✓ Using fallback data`);
      return fallbackResult;
    } catch (fallbackError) {
      console.log(`[DB Query] Fallback also failed:`, fallbackError.message);
    }
  }

  // No fallback or fallback also failed
  throw new Error(
    `Database query failed after ${maxRetries + 1} attempts: ${lastError.message}`
  );
}

/**
 * Get user by email with retry and fallback
 * @param {string} email - User email
 * @returns {Promise} User object or null
 */
export async function getUserByEmail(email) {
  return queryWithRetry(
    () =>
      sql`
        SELECT id, email, password_hash, first_name, last_name, 
               avatar_url, role, status, two_factor_enabled, preferred_language
        FROM users
        WHERE email = ${email.toLowerCase()} AND deleted_at IS NULL
        LIMIT 1
      `,
    {
      fallbackFn: () => {
        const user = getFallbackUser(email);
        return user ? [user] : [];
      },
    }
  );
}

/**
 * Get user by ID with retry
 * @param {string} userId - User ID
 * @returns {Promise} User object or null
 */
export async function getUserById(userId) {
  return queryWithRetry(() =>
    sql`
      SELECT id, email, first_name, last_name, avatar_url, role, 
             status, two_factor_enabled, preferred_language, created_at
      FROM users
      WHERE id = ${userId} AND deleted_at IS NULL
      LIMIT 1
    `
  );
}

/**
 * Get courses with retry and fallback
 * @param {Object} filters - Filter options
 * @returns {Promise} Array of courses
 */
export async function getCourses(filters = {}) {
  const { limit = 50, offset = 0, status = 'published' } = filters;

  return queryWithRetry(
    () =>
      sql`
        SELECT id, slug, title_en, title_ar, description_en, 
               difficulty_level, is_paid, primary_instructor_id,
               status, published_at, created_at
        FROM courses
        WHERE status = ${status} AND deleted_at IS NULL
        ORDER BY created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `,
    {
      fallbackFn: () => getFallbackCourses(),
    }
  );
}

/**
 * Get course by slug with retry and fallback
 * @param {string} slug - Course slug
 * @returns {Promise} Course object or null
 */
export async function getCourseBySlug(slug) {
  return queryWithRetry(
    () =>
      sql`
        SELECT id, slug, title_en, title_ar, description_en, description_ar,
               difficulty_level, is_paid, primary_instructor_id,
               status, published_at, created_at, updated_at
        FROM courses
        WHERE slug = ${slug} AND deleted_at IS NULL
        LIMIT 1
      `,
    {
      fallbackFn: () => {
        const course = getFallbackCourseBySlug(slug);
        return course ? [course] : [];
      },
    }
  );
}

/**
 * Check database connectivity
 * @returns {Promise<boolean>} True if connected, false otherwise
 */
export async function checkDatabaseConnectivity() {
  try {
    await queryWithRetry(
      () => sql`SELECT 1`,
      { maxRetries: 1, timeout: 5000 }
    );
    return true;
  } catch {
    return false;
  }
}
