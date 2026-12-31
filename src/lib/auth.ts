import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { getSessionSecret } from './session-secret.ts';

export interface AuthUser {
  username: string;
  exp: number;
  iat: number;
  jti: string;
}

// Verify JWT token from request
export function verifyToken(request: NextRequest): AuthUser | null {
  try {
    const token = request.cookies.get('auth-token')?.value;
    
    if (!token) {
      return null;
    }

    const jwtSecret = getSessionSecret();
    if (!jwtSecret) {
      return null;
    }

    // Verify and decode the token
    const decoded = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }) as AuthUser;
    return decoded;

  } catch (error) {
    console.error('Token verification failed:', error);
    return null;
  }
}

// Check if user is authenticated
export function isAuthenticated(request: NextRequest): boolean {
  const user = verifyToken(request);
  return user !== null;
}

// Guard for API route handlers: returns a 401 response when there is no valid session,
// or null when the request may continue.
export function requireAuth(request: NextRequest): NextResponse | null {
  if (isAuthenticated(request)) {
    return null;
  }

  return NextResponse.json(
    { success: false, error: 'Sesi tidak valid. Silakan login kembali.' },
    { status: 401 }
  );
}

// Get authenticated user
export function getAuthenticatedUser(request: NextRequest): AuthUser | null {
  return verifyToken(request);
}

// Generate password hash for setup
export async function generatePasswordHash(password: string): Promise<string> {
  const bcrypt = require('bcryptjs');
  const saltRounds = 12; // High security
  return await bcrypt.hash(password, saltRounds);
}
