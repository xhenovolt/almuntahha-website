'use client';

import { useEffect } from 'react';
import ErrorPage from '@/components/ErrorPage';

export default function Error({ error, reset }) {
  useEffect(() => {
    // Log error to console in development
    console.error('Error caught by error boundary:', error);
  }, [error]);

  // Determine status code from error
  const statusCode = error?.statusCode || 500;

  return (
    <div>
      <ErrorPage 
        statusCode={statusCode}
        suggestedActionHref="/"
        suggestedAction="Try Again"
      />
    </div>
  );
}
