// src/app/api/lms/auth/login/route.js
// Supabase LMS Authentication - Login

import { loginUser } from '@/lib/auth-rbac.js';

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return Response.json({
        error: 'Email and password required'
      }, { status: 400 });
    }

    const result = await loginUser(email, password);
    
    return Response.json({
      success: true,
      message: 'Login successful',
      user: {
        id: result.user.id,
        email: result.user.email
      },
      session: result.session
    });
  } catch (error) {
    console.error('Login error:', error);
    return Response.json({
      error: error.message || 'Login failed'
    }, { status: 401 });
  }
}
