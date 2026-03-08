'use client';

import SharedAuthForm from '@/components/SharedAuthForm';
import { AuthProvider } from '@/lib/contexts/AuthContext';

export default function CMSLoginPage() {
  return (
    <AuthProvider system="cms">
      <SharedAuthForm
        title="Al-Muntahha CMS"
        subtitle="Sign in to content management"
        registerPath="/cms/auth/register"
        dashboardPath="/cms/dashboard"
        system="cms"
      />
    </AuthProvider>
  );
}
