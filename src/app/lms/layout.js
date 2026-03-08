/**
 * LMS Layout
 * Main layout wrapper for all LMS pages with navigation
 */

import LMSNavigation from '@/components/lms/LMSNavigation';

export default function LMSLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <LMSNavigation />
      <main className="flex-1 lg:ml-64">
        {children}
      </main>
    </div>
  );
}
