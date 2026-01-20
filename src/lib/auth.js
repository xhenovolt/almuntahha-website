/**
 * SESSION-BASED AUTHENTICATION SYSTEM (Server-only)
 * - HTTP-only cookies (server-side sessions only)
 * - PostgreSQL session store
 * - NO JWT tokens
 * - PBKDF2 for password hashing
 * - CSRF token validation
 * - Production-grade security
 * 
 * ⚠️  SERVER-ONLY: Uses Node.js crypto, cannot be used in middleware or edge
 */

import crypto from 'crypto';
import { pbkdf2Sync, randomBytes, createHash } from 'crypto';
import sql from './db.js';

// Session configuration
export const SESSION_TIMEOUT = 24 * 60 * 60 * 1000; // 24 hours
export const SESSION_REFRESH_THRESHOLD = 60 * 60 * 1000; // Refresh if < 1 hour left
const HASH_ITERATIONS = 100000;
const HASH_ALGORITHM = 'sha256';
const HASH_KEY_LENGTH = 64;

/**
 * Hash a password using PBKDF2
 * @param {string} password - Plain text password
 * @returns {string} Salted hash in format: hash:salt
 */
export function hashPassword(password) {
  const salt = randomBytes(32).toString('hex');
  const hash = pbkdf2Sync(password, salt, HASH_ITERATIONS, HASH_KEY_LENGTH, HASH_ALGORITHM);
  return `${hash.toString('hex')}:${salt}`;
}

/**
 * Verify a password against a stored hash
 * @param {string} password - Plain text password to verify
 * @param {string} storedHash - Stored hash in format: hash:salt
 * @returns {boolean} True if password matches
 */
export function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  
  const [hash, salt] = parts;
  if (!hash || !salt) return false;
  
  try {
    const computed = pbkdf2Sync(password, salt, HASH_ITERATIONS, HASH_KEY_LENGTH, HASH_ALGORITHM);
    return computed.toString('hex') === hash;
  } catch (err) {
    console.error('Password verification error:', err);
    return false;
  }
}

/**
 * Generate a cryptographically secure session ID
 * @returns {string} Session ID
 */
export function generateSessionId() {
  return randomBytes(64).toString('hex');
}

/**
 * Generate CSRF token
 * @returns {string} CSRF token
 */
export function generateCSRFToken() {
  return randomBytes(32).toString('hex');
}

/**
 * Hash CSRF token for storage
 * @param {string} token - CSRF token
 * @returns {string} Hashed token
 */
export function hashCSRFToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Verify CSRF token
 * @param {string} token - CSRF token from request
 * @param {string} hash - Stored hash from session
 * @returns {boolean} True if tokens match
 */
export function verifyCSRFToken(token, hash) {
  if (!token || !hash) return false;
  return hashCSRFToken(token) === hash;
}

/**
 * Create a new session
 * @param {number} userId - User ID
 * @param {string} ipAddress - Client IP address
 * @param {string} userAgent - User agent string
 * @returns {Promise<Object>} Session data with sessionId and csrfToken
 */
export async function createSession(userId, ipAddress = '', userAgent = '') {
  const sessionId = generateSessionId();
  const csrfToken = generateCSRFToken();
  const csrfTokenHash = hashCSRFToken(csrfToken);
  const expiresAt = new Date(Date.now() + SESSION_TIMEOUT);
  
  try {
    await sql`
      INSERT INTO user_sessions (user_id, session_id, csrf_token_hash, ip_address, user_agent, expires_at)
      VALUES (${userId}, ${sessionId}, ${csrfTokenHash}, ${ipAddress}, ${userAgent}, ${expiresAt})
    `;
    
    return {
      sessionId,
      csrfToken,
      expiresAt
    };
  } catch (err) {
    console.error('Error creating session:', err);
    throw new Error('Failed to create session');
  }
}

/**
 * Get session by ID
 * @param {string} sessionId - Session ID from cookie
 * @returns {Promise<Object|null>} Session data or null if expired/invalid
 */
export async function getSession(sessionId) {
  if (!sessionId) return null;
  
  try {
    const result = await sql`
      SELECT id, user_id, csrf_token_hash, expires_at, ip_address, user_agent
      FROM user_sessions
      WHERE session_id = ${sessionId} AND expires_at > NOW() AND revoked_at IS NULL
      LIMIT 1
    `;
    
    if (result.length === 0) return null;
    
    const session = result[0];
    return {
      id: session.id,
      sessionId,
      userId: session.user_id,
      csrfTokenHash: session.csrf_token_hash,
      expiresAt: session.expires_at,
      ipAddress: session.ip_address,
      userAgent: session.user_agent
    };
  } catch (err) {
    console.error('Error getting session:', err);
    return null;
  }
}

/**
 * Get authenticated user data
 * @param {string} sessionId - Session ID
 * @returns {Promise<Object|null>} User data with role and permissions
 */
export async function getSessionUser(sessionId) {
  const session = await getSession(sessionId);
  if (!session) return null;
  
  try {
    const result = await sql`
      SELECT 
        id,
        email,
        username,
        first_name,
        last_name,
        avatar_url,
        role,
        status,
        preferred_language,
        created_at
      FROM users
      WHERE id = ${session.userId} AND status = 'active' AND deleted_at IS NULL
      LIMIT 1
    `;
    
    if (result.length === 0) return null;
    
    const user = result[0];
    
    // Get user permissions
    const permissions = await getUserPermissions(user.id, user.role);
    
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      firstName: user.first_name,
      lastName: user.last_name,
      avatarUrl: user.avatar_url,
      role: user.role,
      permissions,
      language: user.preferred_language,
      createdAt: user.created_at
    };
  } catch (err) {
    console.error('Error getting session user:', err);
    return null;
  }
}

/**
 * Get all permissions for a user role
 * @param {number} userId - User ID
 * @param {string} role - User role
 * @returns {Promise<Array>} Array of permission slugs
 */
export async function getUserPermissions(userId, role) {
  try {
    const result = await sql`
      SELECT DISTINCT p.slug
      FROM permissions p
      INNER JOIN role_permissions rp ON p.id = rp.permission_id
      INNER JOIN roles r ON rp.role_id = r.id
      WHERE r.name = ${role}
      ORDER BY p.slug
    `;
    
    return result.map(row => row.slug);
  } catch (err) {
    console.error('Error getting user permissions:', err);
    return [];
  }
}

/**
 * Check if user has permission
 * @param {number} userId - User ID
 * @param {string} permissionSlug - Permission slug
 * @returns {Promise<boolean>} True if user has permission
 */
export async function hasPermission(userId, permissionSlug) {
  try {
    const result = await sql`
      SELECT 1
      FROM permissions p
      INNER JOIN role_permissions rp ON p.id = rp.permission_id
      INNER JOIN roles r ON rp.role_id = r.id
      INNER JOIN users u ON u.role = r.name
      WHERE u.id = ${userId} AND p.slug = ${permissionSlug}
      LIMIT 1
    `;
    
    return result.length > 0;
  } catch (err) {
    console.error('Error checking permission:', err);
    return false;
  }
}

/**
 * Revoke a session (logout)
 * @param {string} sessionId - Session ID
 * @returns {Promise<boolean>} True if successful
 */
export async function revokeSession(sessionId) {
  try {
    await sql`
      UPDATE user_sessions
      SET revoked_at = NOW()
      WHERE session_id = ${sessionId}
    `;
    return true;
  } catch (err) {
    console.error('Error revoking session:', err);
    return false;
  }
}

/**
 * Revoke all user sessions
 * @param {number} userId - User ID
 * @returns {Promise<boolean>} True if successful
 */
export async function revokeAllUserSessions(userId) {
  try {
    await sql`
      UPDATE user_sessions
      SET revoked_at = NOW()
      WHERE user_id = ${userId} AND revoked_at IS NULL
    `;
    return true;
  } catch (err) {
    console.error('Error revoking user sessions:', err);
    return false;
  }
}

/**
 * Refresh session expiry if needed
 * @param {string} sessionId - Session ID
 * @returns {Promise<Date|null>} New expiry date or null if failed
 */
export async function refreshSessionIfNeeded(sessionId) {
  const session = await getSession(sessionId);
  if (!session) return null;
  
  const timeRemaining = new Date(session.expiresAt).getTime() - Date.now();
  
  // Only refresh if less than 1 hour remaining
  if (timeRemaining < SESSION_REFRESH_THRESHOLD) {
    const newExpiresAt = new Date(Date.now() + SESSION_TIMEOUT);
    
    try {
      await sql`
        UPDATE user_sessions
        SET expires_at = ${newExpiresAt}
        WHERE session_id = ${sessionId}
      `;
      
      return newExpiresAt;
    } catch (err) {
      console.error('Error refreshing session:', err);
      return session.expiresAt;
    }
  }
  
  return session.expiresAt;
}

/**
 * Clean up expired sessions (run periodically)
 * @returns {Promise<number>} Number of deleted sessions
 */
export async function cleanupExpiredSessions() {
  try {
    await sql`
      DELETE FROM user_sessions
      WHERE expires_at < NOW() OR revoked_at < (NOW() - INTERVAL '30 days')
    `;
    
    return true;
  } catch (err) {
    console.error('Error cleaning up sessions:', err);
    return false;
  }
}
