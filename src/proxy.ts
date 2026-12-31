import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { getSessionSecret } from './lib/session-secret.ts';

// Define public routes that don't require authentication
const publicRoutes = ['/login', '/api/auth/login', '/api/auth/logout', '/api/auth/verify'];

// Runs before every matched request (this file was middleware.ts before Next.js 16).
// Route handlers check the session again with requireAuth() from lib/auth.
async function hasValidSession(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get('auth-token')?.value;
  const jwtSecret = getSessionSecret();

  if (!token || !jwtSecret) {
    return false;
  }

  try {
    await jwtVerify(token, new TextEncoder().encode(jwtSecret), { algorithms: ['HS256'] });
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public routes
  if (publicRoutes.includes(pathname)) {
    return NextResponse.next();
  }

  if (await hasValidSession(request)) {
    return NextResponse.next();
  }

  if (pathname.startsWith('/api/')) {
    return NextResponse.json(
      { success: false, error: 'Sesi tidak valid. Silakan login kembali.' },
      { status: 401 }
    );
  }

  return NextResponse.redirect(new URL('/login', request.url));
}

// Configure which routes the proxy should run on
export const config = {
  matcher: [
    // All API routes, whatever the path ends with
    '/api/:path*',
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
