'use client';

import SharedAuthForm from '@/components/SharedAuthForm';
import { AuthProvider } from '@/lib/contexts/AuthContext';

export default function LMSLoginPage() {
  return (
    <AuthProvider system="lms">
      <SharedAuthForm
        title="Al-Muntahha"
        subtitle="Sign in to your learning account"
        registerPath="/lms/auth/register"
        dashboardPath="/dashboard"
        system="lms"
      />
    </AuthProvider>
  );
}
