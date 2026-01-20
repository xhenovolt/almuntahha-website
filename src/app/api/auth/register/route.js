/**
 * POST /api/auth/register
 * Register new user account
 * Auto-assigns 'learner' role by default
 */

import { NextResponse } from 'next/server';
import sql from '@/lib/db.js';
import { hashPassword } from '@/lib/auth.js';
import { validateEmail, validatePassword, validateRequiredFields, checkRateLimit } from '@/lib/validation.js';
import { createdResponse, errorResponse, validationErrorResponse } from '@/lib/api-response.js';
import { logAuditAction } from '@/lib/rbac.js';

const MAX_REGISTRATION_ATTEMPTS = 10;
const REGISTRATION_ATTEMPT_WINDOW = 60 * 60; // 1 hour

export async function POST(request) {
  try {
    // Rate limiting per IP
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const rateLimitKey = `register:${ip}`;
    
    if (!checkRateLimit(rateLimitKey, MAX_REGISTRATION_ATTEMPTS, REGISTRATION_ATTEMPT_WINDOW)) {
      return errorResponse('Too many registration attempts. Please try again later.', 429);
    }
    
    const body = await request.json();
    const { email, password, passwordConfirm, firstName, lastName, username } = body;
    
    // Validate required fields
    const { valid, missing } = validateRequiredFields(body, [
      'email', 'password', 'passwordConfirm', 'firstName', 'lastName'
    ]);
    
    if (!valid) {
      return validationErrorResponse(
        missing.reduce((acc, field) => {
          acc[field] = `${field} is required`;
          return acc;
        }, {})
      );
    }
    
    // Validate email format
    if (!validateEmail(email)) {
      return validationErrorResponse({ email: 'Invalid email format' });
    }
    
    // Validate password strength
    if (!validatePassword(password)) {
      return validationErrorResponse({
        password: 'Password must be at least 8 characters with uppercase and number'
      });
    }
    
    // Validate password confirmation
    if (password !== passwordConfirm) {
      return validationErrorResponse({ passwordConfirm: 'Passwords do not match' });
    }
    
    // Validate name length
    if (firstName.length < 2 || firstName.length > 50) {
      return validationErrorResponse({
        firstName: 'First name must be 2-50 characters'
      });
    }
    
    if (lastName.length < 2 || lastName.length > 50) {
      return validationErrorResponse({
        lastName: 'Last name must be 2-50 characters'
      });
    }
    
    // Check if email already exists
    const emailCheck = await sql`
      SELECT id FROM users
      WHERE email = ${email.toLowerCase()} AND deleted_at IS NULL
      LIMIT 1
    `;
    
    if (emailCheck.length > 0) {
      return errorResponse('Email already registered', 409);
    }
    
    // Check if username exists (if provided)
    if (username) {
      const usernameCheck = await sql`
        SELECT id FROM users
        WHERE username = ${username} AND deleted_at IS NULL
        LIMIT 1
      `;
      
      if (usernameCheck.length > 0) {
        return errorResponse('Username already taken', 409);
      }
    }
    
    // Hash password
    const passwordHash = await hashPassword(password);
    
    // Generate username if not provided
    const finalUsername = username || email.split('@')[0] + Math.random().toString(36).substring(7);
    
    // Create user
    const result = await sql`
      INSERT INTO users (
        email, username, password_hash, first_name, last_name,
        role, status, preferred_language, created_at, updated_at
      )
      VALUES (
        ${email.toLowerCase()},
        ${finalUsername},
        ${passwordHash},
        ${firstName},
        ${lastName},
        'learner',
        'active',
        'en',
        NOW(),
        NOW()
      )
      RETURNING id, email, username, first_name, last_name, role, created_at
    `;
    
    if (result.length === 0) {
      throw new Error('Failed to create user');
    }
    
    const newUser = result[0];
    
    // Log registration
    await logAuditAction(newUser.id, 'REGISTER', 'users', newUser.id, {
      method: 'self_registration',
      email,
      ip,
      userAgent: request.headers.get('user-agent') || ''
    });
    
    // Return success response
    return createdResponse(
      {
        id: newUser.id,
        email: newUser.email,
        username: newUser.username,
        firstName: newUser.first_name,
        lastName: newUser.last_name,
        role: newUser.role
      },
      'Account created successfully. Please log in.'
    );
    
  } catch (error) {
    console.error('Registration error:', error);
    return errorResponse(
      process.env.NODE_ENV === 'development' ? error.message : 'Registration failed',
      500
    );
  }
}
