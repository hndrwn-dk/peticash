import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getSessionSecret } from '../../../../lib/session-secret.ts';

// Force Node.js runtime for this API route
export const runtime = 'nodejs';

// Failed logins per client address. Kept in memory, so each server instance counts on its own.
const loginAttempts = new Map<string, { count: number; lastAttempt: number }>();
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes

// POST /api/auth/login - Authenticate user with security measures
export async function POST(request: NextRequest) {
  try {
    // Vercel sets x-forwarded-for itself and does not pass on a value sent by the client
    const clientIP = request.headers.get('x-forwarded-for') || 
                    request.headers.get('x-real-ip') || 
                    'unknown';

    const { username, password } = await request.json();

    // Validate input
    if (!username || !password) {
      return NextResponse.json(
        { success: false, error: 'Username dan password wajib diisi' },
        { status: 400 }
      );
    }

    // Validate input length and characters
    if (username.length > 50 || password.length > 100) {
      return NextResponse.json(
        { success: false, error: 'Input terlalu panjang' },
        { status: 400 }
      );
    }

    // Get credentials from environment variables (mandatory for security)
    const expectedUsername = process.env.AUTH_USERNAME;
    const expectedPasswordHash = process.env.AUTH_PASSWORD_HASH;
    const jwtSecret = getSessionSecret();

    // Validate that all required environment variables are set
    if (!expectedUsername || !expectedPasswordHash || !jwtSecret) {
      return NextResponse.json(
        { success: false, error: 'Konfigurasi autentikasi tidak lengkap' },
        { status: 500 }
      );
    }

    // Check the limit and count the attempt in one step, with no await in between,
    // so parallel requests are counted too
    const now = Date.now();
    const previous = loginAttempts.get(clientIP);
    const remaining = previous ? previous.lastAttempt + LOCKOUT_DURATION - now : 0;
    const count = previous && remaining > 0 ? previous.count : 0;
    if (count >= MAX_ATTEMPTS) {
      return NextResponse.json(
        { success: false, error: `Terlalu banyak percobaan login. Coba lagi dalam ${Math.ceil(remaining / 60000)} menit.` },
        { status: 429 }
      );
    }
    loginAttempts.set(clientIP, { count: count + 1, lastAttempt: now });

    // Validate username, then password with bcrypt
    if (username !== expectedUsername || !(await bcrypt.compare(password, expectedPasswordHash))) {
      return NextResponse.json(
        { success: false, error: 'Username atau password salah' },
        { status: 401 }
      );
    }

    // Clear failed attempts on successful login
    loginAttempts.delete(clientIP);

    // Generate secure JWT token
    const token = jwt.sign(
      { 
        username, 
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + (8 * 60 * 60), // 8 hours (shorter for security)
        jti: crypto.randomUUID() // Unique token ID for revocation
      },
      jwtSecret,
      { algorithm: 'HS256' }
    );

    // Create response with token
    const response = NextResponse.json({
      success: true,
      message: 'Login berhasil',
      data: {
        username,
        expiresIn: 8 * 60 * 60 // 8 hours in seconds
      }
    });

    // Set secure HTTP-only cookie
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 8 * 60 * 60, // 8 hours
      path: '/'
    });

    // Log successful login
    return response;

  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan saat login' },
      { status: 500 }
    );
  }
}
