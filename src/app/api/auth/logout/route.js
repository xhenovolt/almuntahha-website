/**
 * POST /api/auth/logout
 * Revoke session and clear cookies
 */

import { cookies } from 'next/headers';
import { revokeSession, getSession } from '@/lib/auth.js';
import { logAuditAction } from '@/lib/rbac.js';
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/api-response.js';

export async function POST(request) {
  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get('session_id')?.value;
    
    if (!sessionId) {
      return unauthorizedResponse('Not authenticated');
    }
    
    // Get session to find user ID
    const session = await getSession(sessionId);
    if (!session) {
      return unauthorizedResponse('Invalid session');
    }
    
    const userId = session.userId;
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    
    // Revoke session
    await revokeSession(sessionId);
    
    // Log logout
    await logAuditAction(userId, 'LOGOUT', 'users', userId, {
      ip,
      userAgent: request.headers.get('user-agent') || ''
    });
    
    // Clear cookies
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0, // This deletes the cookie
      path: '/'
    };
    
    const response = successResponse(null, 'Logged out successfully');
    
    // Delete cookies by setting maxAge to 0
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
    
    return response;
    
  } catch (error) {
    console.error('Logout error:', error);
    return errorResponse(
      process.env.NODE_ENV === 'development' ? error.message : 'Logout failed',
      500
    );
  }
}

export { POST };
