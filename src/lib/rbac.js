/**
 * ROLE-BASED ACCESS CONTROL (RBAC) SYSTEM
 * Database-driven permissions and roles
 * Production-grade authorization
 */

import sql from './db.js';

/**
 * Check if user has a specific role
 */
export async function userHasRole(userId, roleName) {
  try {
    const result = await sql`
      SELECT 1 FROM users
      WHERE id = ${userId} AND role = ${roleName} AND status = 'active' AND deleted_at IS NULL
      LIMIT 1
    `;
    return result.length > 0;
  } catch (err) {
    console.error('Error checking user role:', err);
    return false;
  }
}

/**
 * Check if user has a specific permission
 */
export async function userHasPermission(userId, permissionSlug) {
  try {
    const user = await sql`
      SELECT role FROM users
      WHERE id = ${userId} AND status = 'active' AND deleted_at IS NULL
      LIMIT 1
    `;
    
    if (user.length === 0) return false;
    
    const role = user[0].role;
    
    // Check if role has permission
    const result = await sql`
      SELECT 1 FROM permissions p
      INNER JOIN role_permissions rp ON p.id = rp.permission_id
      INNER JOIN roles r ON rp.role_id = r.id
      WHERE r.name = ${role} AND p.slug = ${permissionSlug}
      LIMIT 1
    `;
    
    return result.length > 0;
  } catch (err) {
    console.error('Error checking user permission:', err);
    return false;
  }
}

/**
 * Get user's permissions
 */
export async function getUserPermissions(userId) {
  try {
    const user = await sql`
      SELECT role FROM users
      WHERE id = ${userId} AND status = 'active' AND deleted_at IS NULL
      LIMIT 1
    `;
    
    if (user.length === 0) return [];
    
    const result = await sql`
      SELECT DISTINCT p.slug
      FROM permissions p
      INNER JOIN role_permissions rp ON p.id = rp.permission_id
      INNER JOIN roles r ON rp.role_id = r.id
      WHERE r.name = ${user[0].role}
      ORDER BY p.slug
    `;
    
    return result.map(row => row.slug);
  } catch (err) {
    console.error('Error getting user permissions:', err);
    return [];
  }
}

/**
 * Get all roles
 */
export async function getAllRoles() {
  try {
    return await sql`
      SELECT id, name, description, level, created_at, updated_at
      FROM roles
      ORDER BY level ASC, name ASC
    `;
  } catch (err) {
    console.error('Error getting all roles:', err);
    return [];
  }
}

/**
 * Get all permissions
 */
export async function getAllPermissions() {
  try {
    return await sql`
      SELECT id, name, slug, description, category, created_at
      FROM permissions
      ORDER BY category, slug
    `;
  } catch (err) {
    console.error('Error getting all permissions:', err);
    return [];
  }
}

/**
 * Get permissions for a role
 */
export async function getRolePermissions(roleName) {
  try {
    return await sql`
      SELECT p.id, p.slug, p.name, p.description, p.category
      FROM permissions p
      INNER JOIN role_permissions rp ON p.id = rp.permission_id
      INNER JOIN roles r ON rp.role_id = r.id
      WHERE r.name = ${roleName}
      ORDER BY p.category, p.slug
    `;
  } catch (err) {
    console.error('Error getting role permissions:', err);
    return [];
  }
}

/**
 * Log audit action
 */
export async function logAuditAction(userId, action, resourceType, resourceId, changes = {}) {
  try {
    await sql`
      INSERT INTO audit_logs (user_id, action, resource_type, resource_id, changes, created_at)
      VALUES (${userId}, ${action}, ${resourceType}, ${resourceId}, ${JSON.stringify(changes)}, NOW())
    `;
    return true;
  } catch (err) {
    console.error('Error logging audit action:', err);
    return false;
  }
}

/**
 * Get audit log
 */
export async function getAuditLog(resourceType, resourceId, limit = 50) {
  try {
    return await sql`
      SELECT 
        id, user_id, action, resource_type, resource_id, changes, created_at
      FROM audit_logs
      WHERE resource_type = ${resourceType} AND resource_id = ${resourceId}
      ORDER BY created_at DESC
      LIMIT ${limit}
    `;
  } catch (err) {
    console.error('Error getting audit log:', err);
    return [];
  }
}
