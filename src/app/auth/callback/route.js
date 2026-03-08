/**
 * OAuth Callback Handler
 * Handles Supabase OAuth provider redirects (Google, GitHub, etc)
 * Required for OAuth provider flow completion
 */

import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function GET(request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const redirectParam = requestUrl.searchParams.get('redirect');

  console.log('[OAuth Callback] Code:', code ? 'present' : 'missing', 'Redirect:', redirectParam);

  if (code) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY
    );

    try {
      // Exchange code for session
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);

      if (error) {
        console.error('[OAuth Callback] Error exchanging code:', error.message);
        return NextResponse.redirect(
          `${requestUrl.origin}/lms/auth/login?error=${encodeURIComponent('Authentication failed. Please try again.')}`
        );
      }

      console.log('[OAuth Callback] Session established for user:', data.user?.id);

      // Get user's role to determine correct dashboard for LMS
      let redirectTo = redirectParam || '/dashboard';
      
      // Check if this is an LMS login by checking if redirect contains /lms
      const isLMSLogin = redirectTo.includes('/lms') || requestUrl.origin.includes('/lms');
      
      if (isLMSLogin && data.user) {
        try {
          // Get user role from profiles table
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', data.user.id)
            .single();

          if (!profileError && profile?.role) {
            const role = profile.role;
            console.log('[OAuth Callback] User role:', role);
            
            // Determine role-based dashboard
            if (['super_admin', 'admin'].includes(role)) {
              redirectTo = '/lms/superadmin/dashboard';
            } else if (['teacher', 'instructor'].includes(role)) {
              redirectTo = '/lms/teacher/dashboard';
            } else {
              redirectTo = '/lms/learner/dashboard';
            }
          }
        } catch (roleError) {
          console.error('[OAuth Callback] Error fetching user role:', roleError);
          // Continue with default redirect
        }
      }

      console.log('[OAuth Callback] Redirecting to:', redirectTo);

      // Successful authentication - redirect to the requested page
      return NextResponse.redirect(`${requestUrl.origin}${redirectTo}`);
    } catch (error) {
      console.error('[OAuth Callback] Unexpected error:', error.message);
      return NextResponse.redirect(
        `${requestUrl.origin}/lms/auth/login?error=${encodeURIComponent('An unexpected error occurred.')}`
      );
    }
  }

  // No code provided
  console.log('[OAuth Callback] No authorization code provided');
  return NextResponse.redirect(`${requestUrl.origin}/lms/auth/login`);
}
