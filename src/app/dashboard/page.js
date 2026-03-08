/**
 * Main Dashboard Page (Phase 1 LMS)
 * Routes to correct dashboard based on user role
 */

import { redirect } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';

async function getDashboardForUser() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY
  );

  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      redirect('/lms/auth/login');
    }

    // Get user role from database
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    const userRole = userData?.role || 'learner';

    // Route based on role
    if (userRole === 'super_admin' || userRole === 'admin') {
      redirect('/cms/admin/dashboard');
    } else if (userRole === 'instructor') {
      redirect('/lms/teacher/dashboard');
    } else {
      redirect('/lms/learner/dashboard');
    }
  } catch (error) {
    console.error('Error getting user dashboard:', error);
    redirect('/lms/auth/login');
  }
}

export const metadata = {
  title: 'Dashboard | Al-Muntahha LMS',
  description: 'Your personalized learning dashboard'
};

export default async function DashboardPage() {
  await getDashboardForUser();
  return null;
}
