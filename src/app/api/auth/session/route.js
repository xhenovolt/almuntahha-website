/**
 * GET /api/auth/session
 * Get current session user data
 * Requires active session cookie
 */

import { cookies } from 'next/headers';
import { getSessionUser, refreshSessionIfNeeded } from '@/lib/auth.js';
import { unauthorizedResponse, successResponse } from '@/lib/api-response.js';

export async function GET(request) {
  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get('session_id')?.value;
    
    if (!sessionId) {
      return unauthorizedResponse('No active session');
    }
    
    // Get user from session
    const user = await getSessionUser(sessionId);
    
    if (!user) {
      // Session expired or invalid, clear cookies
      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 0,
        path: '/'
      };
      
      cookieStore.set({
        name: 'session_id',
        value: '',
        ...cookieOptions
      });
      
      cookieStore.set({
        name: 'csrf_token',
        value: '',
        ...cookieOptions
      });
      
      return unauthorizedResponse('Session expired');
    }
    
    // Refresh session if needed
    const newExpiresAt = await refreshSessionIfNeeded(sessionId);
    
    return successResponse(
      {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
        role: user.role,
        permissions: user.permissions,
        language: user.language
      },
      'Session active'
    );
    
  } catch (error) {
    console.error('Session check error:', error);
    return unauthorizedResponse('Invalid session');
  }
}
