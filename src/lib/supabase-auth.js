/**
 * Supabase Authentication Utilities
 * Handles all auth operations: signup, signin, logout, password reset
 */

import { supabase } from './supabase-client';

/**
 * Sign up a new user with email and password
 * Automatically creates a profile in the profiles table via trigger
 */
export async function signUp(email, password, fullName = '') {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          language_preference: 'en'
        }
      }
    });

    if (error) throw error;

    return {
      success: true,
      user: data.user,
      session: data.session,
      message: 'Sign up successful! Please check your email to confirm your account.'
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Sign up failed'
    };
  }
}

/**
 * Sign in with email and password
 * Returns user data and session
 */
export async function signIn(email, password) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    if (!data.user) {
      throw new Error('No user returned from authentication');
    }

    return {
      success: true,
      user: data.user,
      session: data.session,
      email: data.user.email
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Sign in failed. Please check your credentials.'
    };
  }
}

/**
 * Sign in with Google OAuth
 * Redirects to Supabase OAuth provider
 */
export async function signInWithGoogle(redirectTo = '/dashboard') {
  try {
    // Build the callback URL with redirect parameter
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const callbackUrl = new URL('/auth/callback', origin);
    callbackUrl.searchParams.set('redirect', redirectTo);

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callbackUrl.toString()
      }
    });

    if (error) throw error;
    return {
      success: true,
      data: data
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Google sign-in failed'
    };
  }
}

/**
 * Get current authenticated user
 */
export async function getCurrentAuthUser() {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return user;
  } catch (error) {
    console.error('Error getting auth user:', error);
    return null;
  }
}

/**
 * Get current session
 */
export async function getCurrentSession() {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    return session;
  } catch (error) {
    console.error('Error getting session:', error);
    return null;
  }
}

/**
 * Sign out the current user
 */
export async function signOut() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Sign out failed'
    };
  }
}

/**
 * Get user profile from profiles table
 * (Created automatically by trigger on auth.users signup)
 */
export async function getUserProfile(userId) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
}

/**
 * Update user profile
 */
export async function updateUserProfile(userId, updates) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return {
      success: true,
      data
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Failed to update profile'
    };
  }
}

/**
 * Update user auth metadata
 */
export async function updateUserMetadata(updates) {
  try {
    const { data, error } = await supabase.auth.updateUser({
      data: updates
    });

    if (error) throw error;
    return {
      success: true,
      user: data.user
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Failed to update user'
    };
  }
}

/**
 * Send password reset email
 */
export async function resetPassword(email) {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`
    });

    if (error) throw error;
    return {
      success: true,
      message: 'Password reset email sent. Please check your inbox.'
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Failed to send reset email'
    };
  }
}

/**
 * Update user password
 */
export async function updatePassword(newPassword) {
  try {
    const { error } = await supabase.auth.updateUser({
      password: newPassword
    });

    if (error) throw error;
    return {
      success: true,
      message: 'Password updated successfully'
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Failed to update password'
    };
  }
}

/**
 * Listen to auth state changes
 * Returns unsubscribe function
 */
export function onAuthStateChange(callback) {
  try {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
    return subscription;
  } catch (error) {
    console.error('Error setting up auth listener:', error);
    return null;
  }
}

/**
 * Check if user has a specific role
 */
export async function userHasRole(userId, role) {
  try {
    const { data, error } = await supabase
      .rpc('user_has_role', { user_id: userId, role_name: role });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error checking user role:', error);
    return false;
  }
}

/**
 * Get user's role
 */
export async function getUserRole(userId) {
  try {
    const { data, error } = await supabase
      .rpc('get_user_role', { user_id: userId });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching user role:', error);
    return null;
  }
}
