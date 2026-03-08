// src/lib/auth-rbac.js
// Authentication and Role-Based Access Control (RBAC) for LMS
// Handles user authentication, role management, and permission checking

import { supabase, supabaseAdmin } from './supabase-client.js';

// ============================================================================
// AUTHENTICATION FUNCTIONS
// ============================================================================

/**
 * Register a new user
 */
export async function registerUser(email, password, userData) {
  try {
    // Create Supabase Auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password
    });

    if (authError) throw authError;

    // Create user profile in users table
    const { data: userProfile, error: profileError } = await supabase
      .from('users')
      .insert({
        auth_id: authData.user.id,
        email,
        first_name: userData.firstName || '',
        last_name: userData.lastName || '',
        phone_number: userData.phoneNumber || '',
        role: userData.role || 'learner',
        language_preference: userData.languagePreference || 'en',
        country: userData.country || ''
      })
      .select()
      .single();

    if (profileError) throw profileError;

    // If learner, create learner profile
    if (userData.role === 'learner') {
      const { error: learnerError } = await supabase
        .from('learners')
        .insert({
          user_id: userProfile.id,
          guardian_name: userData.guardianName || '',
          guardian_email: userData.guardianEmail || '',
          guardian_phone_number: userData.guardianPhone || '',
          date_of_birth: userData.dateOfBirth || null,
          age_group: userData.ageGroup || '',
          admission_date: new Date().toISOString().split('T')[0]
        });

      if (learnerError) throw learnerError;
    }

    // If teacher, create teacher profile
    if (userData.role === 'teacher') {
      const { error: teacherError } = await supabase
        .from('teachers')
        .insert({
          user_id: userProfile.id,
          subject_specialization: userData.specialization || '',
          qualification: userData.qualification || '',
          experience_years: userData.experienceYears || 0
        });

      if (teacherError) throw teacherError;
    }

    return { success: true, user: userProfile };
  } catch (error) {
    console.error('Error registering user:', error);
    throw error;
  }
}

/**
 * Login user
 */
export async function loginUser(email, password) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    // Create session record
    await recordUserSession(data.user.id);

    return { success: true, user: data.user, session: data.session };
  } catch (error) {
    console.error('Error logging in user:', error);
    throw error;
  }
}

/**
 * Logout user
 */
export async function logoutUser() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error logging out user:', error);
    throw error;
  }
}

/**
 * Reset password request
 */
export async function resetPasswordRequest(email) {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_API_URL}/auth/reset-password`
    });

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error requesting password reset:', error);
    throw error;
  }
}

/**
 * Update password
 */
export async function updatePassword(newPassword) {
  try {
    const { error } = await supabase.auth.updateUser({
      password: newPassword
    });

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error updating password:', error);
    throw error;
  }
}

/**
 * Get current user with role
 */
export async function getCurrentUserWithRole() {
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return null;
    }

    const { data: userProfile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('auth_id', user.id)
      .single();

    if (profileError) return null;

    return userProfile;
  } catch (error) {
    console.error('Error getting current user with role:', error);
    return null;
  }
}

// ============================================================================
// SESSION MANAGEMENT
// ============================================================================

/**
 * Record user session
 */
export async function recordUserSession(userId, ipAddress = '', userAgent = '') {
  try {
    const { error } = await supabase
      .from('user_sessions')
      .insert({
        user_id: userId,
        ip_address: ipAddress,
        user_agent: userAgent,
        expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
      });

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error recording session:', error);
    return false;
  }
}

/**
 * Get active sessions for user
 */
export async function getActiveSessions(userId) {
  try {
    const { data, error } = await supabase
      .from('user_sessions')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .gt('expires_at', new Date().toISOString());

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error getting active sessions:', error);
    return [];
  }
}

/**
 * End user session
 */
export async function endUserSession(sessionId) {
  try {
    const { error } = await supabase
      .from('user_sessions')
      .update({
        is_active: false,
        logout_at: new Date().toISOString()
      })
      .eq('id', sessionId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error ending session:', error);
    return false;
  }
}

// ============================================================================
// ROLE-BASED ACCESS CONTROL (RBAC)
// ============================================================================

/**
 * Get role permissions
 */
export async function getRolePermissions(role) {
  try {
    const { data, error } = await supabase
      .from('roles_permissions')
      .select('allowed_actions')
      .eq('role_name', role)
      .single();

    if (error) throw error;

    // Parse JSON array of permissions
    return data.allowed_actions || [];
  } catch (error) {
    console.error('Error getting role permissions:', error);
    return [];
  }
}

/**
 * Check if user has permission
 */
export async function checkPermission(userId, requiredPermission) {
  try {
    const userProfile = await getUserProfile(userId);
    
    if (!userProfile) return false;

    const permissions = await getRolePermissions(userProfile.role);
    return permissions.includes(requiredPermission);
  } catch (error) {
    console.error('Error checking permission:', error);
    return false;
  }
}

/**
 * Check if user has any of the required permissions
 */
export async function checkAnyPermission(userId, permissions) {
  try {
    const userProfile = await getUserProfile(userId);
    
    if (!userProfile) return false;

    const userPermissions = await getRolePermissions(userProfile.role);
    return permissions.some(p => userPermissions.includes(p));
  } catch (error) {
    console.error('Error checking any permission:', error);
    return false;
  }
}

/**
 * Check if user has all required permissions
 */
export async function checkAllPermissions(userId, permissions) {
  try {
    const userProfile = await getUserProfile(userId);
    
    if (!userProfile) return false;

    const userPermissions = await getRolePermissions(userProfile.role);
    return permissions.every(p => userPermissions.includes(p));
  } catch (error) {
    console.error('Error checking all permissions:', error);
    return false;
  }
}

/**
 * Verify user can access resource
 */
export async function verifyResourceAccess(userId, resourceType, resourceId) {
  try {
    const userProfile = await getUserProfile(userId);
    
    if (!userProfile) return false;

    // Owner can access everything
    if (userProfile.role === 'owner') return true;

    switch (resourceType) {
      case 'class':
        // Teacher can access their own classes
        if (userProfile.role === 'teacher') {
          const { data } = await supabase
            .from('classes')
            .select('teacher_id')
            .eq('id', resourceId)
            .single();
          
          if (!data) return false;
          
          const teacher = await getTeacherProfile(userId);
          return data.teacher_id === teacher.id;
        }
        
        // Learner can access classes they're enrolled in
        if (userProfile.role === 'learner') {
          const { data } = await supabase
            .from('class_enrollments')
            .select('*')
            .eq('learner_id', resourceId)
            .eq('class_id', resourceId);
          
          return !!data && data.length > 0;
        }
        return false;

      case 'lesson':
        // Teachers can access lessons they created
        if (userProfile.role === 'teacher') {
          const { data } = await supabase
            .from('lessons')
            .select('teacher_id')
            .eq('id', resourceId)
            .single();
          
          const teacher = await getTeacherProfile(userId);
          return data?.teacher_id === teacher.id;
        }
        
        // Learners can access assigned lessons
        if (userProfile.role === 'learner') {
          const { data } = await supabase
            .from('lesson_assignments')
            .select('*')
            .eq('lesson_id', resourceId)
            .eq('learner_id', resourceId);
          
          return !!data && data.length > 0;
        }
        return false;

      default:
        return false;
    }
  } catch (error) {
    console.error('Error verifying resource access:', error);
    return false;
  }
}

// ============================================================================
// USER MANAGEMENT (Admin Functions)
// ============================================================================

/**
 * Get user by ID
 */
export async function getUserProfile(userId) {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error getting user profile:', error);
    return null;
  }
}

/**
 * Update user profile
 */
export async function updateUserProfile(userId, updates) {
  try {
    const { data, error } = await supabase
      .from('users')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
}

/**
 * Deactivate user
 */
export async function deactivateUser(userId) {
  try {
    const { error } = await supabase
      .from('users')
      .update({ is_active: false })
      .eq('id', userId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deactivating user:', error);
    return false;
  }
}

/**
 * Activate user
 */
export async function activateUser(userId) {
  try {
    const { error } = await supabase
      .from('users')
      .update({ is_active: true })
      .eq('id', userId)
      .single();

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error activating user:', error);
    return false;
  }
}

/**
 * List users by role
 */
export async function listUsersByRole(role, limit = 100, offset = 0) {
  try {
    const { data, error, count } = await supabase
      .from('users')
      .select('*', { count: 'exact' })
      .eq('role', role)
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { users: data, total: count };
  } catch (error) {
    console.error('Error listing users by role:', error);
    return { users: [], total: 0 };
  }
}

/**
 * Change user role
 */
export async function changeUserRole(userId, newRole) {
  try {
    const { error } = await supabase
      .from('users')
      .update({ role: newRole })
      .eq('id', userId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error changing user role:', error);
    return false;
  }
}

// ============================================================================
// AUDIT LOGGING
// ============================================================================

/**
 * Log action to audit table
 */
export async function logAuditAction(userId, tableName, action, recordId, oldValues = null, newValues = null) {
  try {
    const { error } = await supabase
      .from('audit_logs')
      .insert({
        user_id: userId,
        table_name: tableName,
        action,
        record_id: recordId,
        old_values: oldValues,
        new_values: newValues
      });

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error logging audit action:', error);
    return false;
  }
}

/**
 * Get audit logs for user
 */
export async function getAuditLogs(userId = null, limit = 100) {
  try {
    let query = supabase
      .from('audit_logs')
      .select('*');

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error getting audit logs:', error);
    return [];
  }
}

// ============================================================================
// MIDDLEWARE & GUARDS
// ============================================================================

/**
 * Middleware: Check if user is authenticated
 */
export async function requireAuth(userId) {
  if (!userId) {
    throw new Error('Authentication required');
  }
  
  const user = await getUserProfile(userId);
  if (!user || !user.is_active) {
    throw new Error('User not found or inactive');
  }
  
  return user;
}

/**
 * Middleware: Check if user has specific role
 */
export async function requireRole(userId, roles) {
  const user = await requireAuth(userId);
  
  if (!roles.includes(user.role)) {
    throw new Error(`Unauthorized: User does not have required role. Required: ${roles.join(', ')}`);
  }
  
  return user;
}

/**
 * Middleware: Check if user has specific permission
 */
export async function requirePermission(userId, permission) {
  const user = await requireAuth(userId);
  
  const hasPermission = await checkPermission(userId, permission);
  if (!hasPermission) {
    throw new Error(`Unauthorized: User does not have permission: ${permission}`);
  }
  
  return user;
}

export default {
  // Authentication
  registerUser,
  loginUser,
  logoutUser,
  resetPasswordRequest,
  updatePassword,
  getCurrentUserWithRole,

  // Session
  recordUserSession,
  getActiveSessions,
  endUserSession,

  // RBAC
  getRolePermissions,
  checkPermission,
  checkAnyPermission,
  checkAllPermissions,
  verifyResourceAccess,

  // User Management
  getUserProfile,
  updateUserProfile,
  deactivateUser,
  activateUser,
  listUsersByRole,
  changeUserRole,

  // Audit
  logAuditAction,
  getAuditLogs,

  // Middleware
  requireAuth,
  requireRole,
  requirePermission
};
