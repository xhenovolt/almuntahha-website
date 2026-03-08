// src/app/api/lms/auth/register/route.js
// Supabase LMS Authentication - Register

import { registerUser } from '@/lib/auth-rbac.js';

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      email,
      password,
      firstName,
      lastName,
      role = 'learner',
      phoneNumber,
      country,
      languagePreference = 'en',
      ...extraData
    } = body;

    if (!email || !password || !firstName || !lastName) {
      return Response.json({
        error: 'Missing required fields: email, password, firstName, lastName'
      }, { status: 400 });
    }

    const userData = {
      firstName,
      lastName,
      role,
      phoneNumber: phoneNumber || '',
      country: country || '',
      languagePreference,
      ...extraData
    };

    const result = await registerUser(email, password, userData);
    
    return Response.json({
      success: true,
      message: 'User registered successfully',
      user: result.user
    }, { status: 201 });
  } catch (error) {
    console.error('Registration error:', error);
    return Response.json({
      error: error.message || 'Registration failed'
    }, { status: 400 });
  }
}
