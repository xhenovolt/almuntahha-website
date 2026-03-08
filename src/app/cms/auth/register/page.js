'use client';

import SharedRegisterForm from '@/components/SharedRegisterForm';
import { AuthProvider } from '@/lib/contexts/AuthContext';

export default function CMSRegisterPage() {
  return (
    <AuthProvider system="cms">
      <SharedRegisterForm
        title="Al-Muntahha CMS"
        subtitle="Create your content management account"
        loginPath="/cms/auth/login"
        system="cms"
      />
    </AuthProvider>
  );
}
