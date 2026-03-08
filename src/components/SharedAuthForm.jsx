'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, Loader, AlertCircle } from 'lucide-react';
import { signIn, signInWithGoogle, getUserProfile } from '@/lib/supabase-auth';

/**
 * SharedAuthForm - Reusable login form for both LMS and CMS
 * Integrated with Supabase Authentication
 * Can be customized with title, subtitle, and redirect paths
 */
export default function SharedAuthForm({
  title = 'Al-Muntahha',
  subtitle = 'Sign in to your account',
  registerPath = '/register',
  dashboardPath = '/dashboard',
  system = 'lms'
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || dashboardPath;

  // Helper function to get role-based dashboard URL
  const getRoleDashboard = (role) => {
    // Only apply role-based routing for LMS system
    if (system !== 'lms') {
      return dashboardPath;
    }

    if (['super_admin', 'admin'].includes(role)) {
      return '/lms/superadmin/dashboard';
    } else if (['teacher', 'instructor'].includes(role)) {
      return '/lms/teacher/dashboard';
    } else {
      return '/lms/learner/dashboard';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Sign in with Supabase
      const result = await signIn(email, password);

      if (!result.success) {
        setError(result.error || 'Login failed');
        setLoading(false);
        return;
      }

      // Get user's role for LMS system to determine correct dashboard
      let finalRedirectUrl = redirectUrl;
      
      if (system === 'lms' && result.user) {
        try {
          const profile = await getUserProfile(result.user.id);
          if (profile?.role) {
            finalRedirectUrl = getRoleDashboard(profile.role);
            console.log('[Login Form] User role:', profile.role, '- Redirecting to:', finalRedirectUrl);
          } else {
            console.log('[Login Form] No role found in profile, using default redirect');
          }
        } catch (error) {
          console.error('[Login Form] Error fetching user profile:', error);
          // Continue with default redirect
        }
      }

      // Success - redirect to role-based dashboard or original page
      console.log('[Login Form] Sign in successful, redirecting to:', finalRedirectUrl);
      
      // Use window.location for reliable navigation (ensures full page reload with fresh auth state)
      window.location.href = finalRedirectUrl;
    } catch (err) {
      console.error('[Login Form] Error during login:', err);
      setError(err.message || 'An error occurred during login');
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);

    try {
      const result = await signInWithGoogle(redirectUrl);

      if (!result.success) {
        setError(result.error || 'Google sign-in failed');
        setGoogleLoading(false);
        return;
      }

      // Google OAuth will handle the redirect
    } catch (err) {
      setError(err.message || 'An error occurred during Google sign-in');
      setGoogleLoading(false);
    }
  };

  const getGradientColors = () => {
    if (system === 'cms') {
      return {
        gradient: 'from-blue-400 to-blue-500',
        button: 'from-blue-500 to-blue-600',
        hover: 'hover:from-blue-600 hover:to-blue-700',
        focus: 'focus:ring-blue-500',
        text: 'text-blue-600 dark:text-blue-400'
      };
    }
    // LMS default amber colors
    return {
      gradient: 'from-amber-400 to-amber-500',
      button: 'from-amber-500 to-amber-600',
      hover: 'hover:from-amber-600 hover:to-amber-700',
      focus: 'focus:ring-amber-500',
      text: 'text-amber-600 dark:text-amber-400'
    };
  };

  const colors = getGradientColors();

  return (
    <main className={`min-h-screen bg-gradient-to-br ${system === 'cms' ? 'from-blue-50 to-cyan-50 dark:from-slate-950 dark:to-slate-900' : 'from-amber-50 to-orange-50 dark:from-slate-950 dark:to-slate-900'} flex items-center justify-center px-4 py-12`}>
      <div className="w-full max-w-md">
        {/* Logo & Header */}
        <div className="text-center mb-8">
          <div className={`w-16 h-16 bg-gradient-to-r ${colors.gradient} rounded-full flex items-center justify-center mx-auto mb-4`}>
            <span className="text-white font-bold text-2xl">AM</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {title}
          </h1>
          <p className={`text-gray-600 dark:text-gray-400 mb-1`}>
            {subtitle}
          </p>
          <span className={`text-xs font-semibold uppercase tracking-wide ${colors.text} px-3 py-1 inline-block mt-2 bg-opacity-10 rounded-full`}>
            {system === 'cms' ? '📊 CMS Portal' : '📚 Learning Platform'}
          </span>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3">
            <AlertCircle size={20} className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email Input */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg ${colors.focus} focus:ring-2 focus:border-transparent dark:text-white outline-none transition`}
                required
                disabled={loading}
              />
            </div>
          </div>

          {/* Password Input */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-lg ${colors.focus} focus:ring-2 focus:border-transparent dark:text-white outline-none transition`}
                required
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {/* Forgot Password Link */}
          <div className="text-right">
            <Link href="/forgot-password" className={`text-sm ${colors.text} hover:underline`}>
              Forgot password?
            </Link>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || googleLoading}
            className={`w-full bg-gradient-to-r ${colors.button} ${colors.hover} disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-2.5 rounded-lg transition flex items-center justify-center gap-2`}
          >
            {loading ? (
              <>
                <Loader size={18} className="animate-spin" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>

          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading || googleLoading}
            className="w-full bg-white dark:bg-slate-800 border-2 border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-gray-900 dark:text-white font-semibold py-2.5 rounded-lg transition flex items-center justify-center gap-2"
          >
            {googleLoading ? (
              <>
                <Loader size={18} className="animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Sign in with Google
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300 dark:border-slate-600"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white dark:bg-slate-950 text-gray-500 dark:text-gray-400">
              Don't have an account?
            </span>
          </div>
        </div>

        {/* Sign Up Link */}
        <Link
          href={registerPath}
          className="w-full block text-center bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-900 dark:text-white font-semibold py-2.5 rounded-lg transition"
        >
          Create Account
        </Link>
      </div>
    </main>
  );
}
