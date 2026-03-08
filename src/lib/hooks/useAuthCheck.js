'use client';

import { useCurrentSession } from '@/lib/multi-user-session';
import { useRouter } from 'next/navigation';

/**
 * Hook to check authentication and redirect to appropriate login
 * redirectTo: URL to redirect after login
 * system: 'lms' or 'cms' - determines which login page
 */
export function useAuthCheck(system = 'lms') {
  const { session } = useCurrentSession();
  const router = useRouter();

  const requireAuth = (redirectTo) => {
    if (!session) {
      router.push(`/${system}/auth/login?redirect=${encodeURIComponent(redirectTo)}`);
      return false;
    }
    return true;
  };

  const checkAndNavigate = (path) => {
    if (!session) {
      router.push(`/${system}/auth/login?redirect=${encodeURIComponent(path)}`);
    } else {
      router.push(path);
    }
  };

  return {
    isAuthenticated: !!session,
    session,
    requireAuth,
    checkAndNavigate
  };
}
