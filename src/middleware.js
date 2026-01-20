/**
 * MIDDLEWARE - SESSION VALIDATION
 * Edge Runtime compatible - does NOT use Node.js crypto
 * Simply passes session ID to server-side handlers
 */

import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

// Public routes
const PUBLIC_ROUTES = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/courses',
  '/api/pages',
  '/api/programs',
  '/api/org-info',
];

// Protected routes
const PROTECTED_ROUTES = [
  '/api/admin',
  '/api/instructor',
  '/admin',
  '/instructor',
  '/dashboard',
];

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  
  // Skip for static files
  if (pathname.startsWith('/_next') || pathname.startsWith('/public')) {
    return NextResponse.next();
  }
  
  const isPublic = PUBLIC_ROUTES.some(r => pathname.startsWith(r));
  const isProtected = PROTECTED_ROUTES.some(r => pathname.startsWith(r));
  
  const cookieStore = await cookies();
  const sessionId = cookieStore.get('session_id')?.value;
  
  // If protected and no session, redirect
  if (isProtected && !sessionId) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  
  // Pass session ID via headers for server-side use
  const headers = new Headers(request.headers);
  if (sessionId) {
    headers.set('x-session-id', sessionId);
  }
  
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ['/((?!_next|public|favicon).*)', '/api/:path*'],
};
