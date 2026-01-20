/**
 * Learner Dashboard Page
 * Shows enrolled courses, resume learning, and progress tracking
 */

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import DashboardClient from './DashboardClient';

// Verify authentication server-side
async function getSessionUser() {
  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get('session_id')?.value;

    if (!sessionId) {
      return null;
    }

    // Validate session (you might want to call your auth API)
    return { sessionId };
  } catch {
    return null;
  }
}

export const metadata = {
  title: 'My Learning Dashboard | Al-Muntahha',
  description: 'Track your Islamic learning progress and continue your courses.'
};

export default async function DashboardPage() {
  const session = await getSessionUser();

  if (!session) {
    redirect('/auth/login?redirectTo=/dashboard');
  }

  return <DashboardClient />;
}
