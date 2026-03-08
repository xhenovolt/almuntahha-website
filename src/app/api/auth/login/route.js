/**
 * POST /api/auth/login
 * Authenticate user with email and password
 * Returns HTTP-only session cookie
 */

import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  createSession,
  verifyPassword,
  generateCSRFToken
} from '@/lib/auth.js';
import { validateEmail, checkRateLimit } from '@/lib/validation.js';
import { errorResponse, successResponse, validationErrorResponse } from '@/lib/api-response.js';
import { logAuditAction } from '@/lib/rbac.js';
import { getUserByEmail } from '@/lib/db-helpers.js';

const SESSION_COOKIE_NAME = 'session_id';
const CSRF_COOKIE_NAME = 'csrf_token';
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_ATTEMPT_WINDOW = 15 * 60 * 1000; // 15 minutes

// Track login attempts (in production, use Redis)
const loginAttempts = new Map();

export async function POST(request) {
  try {
    // Rate limiting
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const rateLimitKey = `login:${ip}`;
    
    if (!checkRateLimit(rateLimitKey, MAX_LOGIN_ATTEMPTS, 900)) {
      return errorResponse('Too many login attempts. Please try again later.', 429);
    }
    
    const body = await request.json();
    const { email, password } = body;
    
    // Validate input
    if (!email || !password) {
      return validationErrorResponse({
        email: !email ? 'Email is required' : null,
        password: !password ? 'Password is required' : null
      });
    }
    
    if (!validateEmail(email)) {
      return validationErrorResponse({ email: 'Invalid email format' });
    }
    
    if (password.length < 6) {
      return errorResponse('Invalid credentials', 401);
    }
    
    // Get user from database with retry logic
    let result;
    try {
      result = await getUserByEmail(email);
    } catch (err) {
      console.error('Database connection failed:', err);
      return errorResponse('Service temporarily unavailable. Please try again.', 503);
    }
    
    if (result?.length === 0 || !result) {
      // Don't reveal if email exists
      return errorResponse('Invalid credentials', 401);
    }
    
    const user = result[0];
    
    // Check if user account is active
    if (user.status !== 'active') {
      return errorResponse('Account is not active', 401);
    }
    
    // Verify password
    const isPasswordValid = await verifyPassword(password, user.password_hash);
    
    if (!isPasswordValid) {
      // Log failed attempt
      await logAuditAction(user.id, 'LOGIN_FAILED', 'users', user.id, {
        reason: 'Invalid password',
        ip
      });
      
      return errorResponse('Invalid credentials', 401);
    }
    
    // Create session
    const userAgent = request.headers.get('user-agent') || '';
    let sessionData;
    
    try {
      sessionData = await createSession(user.id, ip, userAgent);
    } catch (err) {
      console.error('Session creation error:', err);
      return errorResponse('Failed to create session', 500);
    }
    
    // Update last login
    await sql`
      UPDATE users
      SET last_login_at = NOW()
      WHERE id = ${user.id}
    `.catch(err => console.error('Failed to update last_login_at:', err));
    
    // Log successful login
    await logAuditAction(user.id, 'LOGIN_SUCCESS', 'users', user.id, {
      ip,
      userAgent
    });
    
    // Set cookies
    const cookieStore = await cookies();
    
    // Session cookie (HTTP-only, Secure, SameSite)
    cookieStore.set({
      name: SESSION_COOKIE_NAME,
      value: sessionData.sessionId,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60, // 24 hours
      path: '/'
    });
    
    // CSRF token cookie (can be read by JS, but validated on server)
    cookieStore.set({
      name: CSRF_COOKIE_NAME,
      value: sessionData.csrfToken,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60,
      path: '/'
    });
    
    // Return success response
    return successResponse(
      {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        avatarUrl: user.avatar_url,
        fullName: `${user.first_name} ${user.last_name}`.trim(),
        role: user.role
      },
      'Login successful',
      200
    );
    
  } catch (error) {
    console.error('Login error:', error);
    return errorResponse(
      process.env.NODE_ENV === 'development' ? error.message : 'Login failed',
      500
    );
  }
}

export { POST };
