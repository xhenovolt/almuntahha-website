'use client';

import SharedRegisterForm from '@/components/SharedRegisterForm';
import { AuthProvider } from '@/lib/contexts/AuthContext';

export default function LMSRegisterPage() {
  return (
    <AuthProvider system="lms">
      <SharedRegisterForm
        title="Al-Muntahha"
        subtitle="Create your learning account"
        loginPath="/lms/auth/login"
        system="lms"
      />
    </AuthProvider>
  );
}
