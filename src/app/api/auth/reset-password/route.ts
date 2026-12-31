import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';

// Force Node.js runtime for this API route
export const runtime = 'nodejs';
import jwt from 'jsonwebtoken';
import { requireAuth } from '@/lib/auth';
import { getSessionSecret } from '../../../../lib/session-secret.ts';

// Same limits as login. There is one account, so one counter is enough. Like the login counter,
// it lives in memory, so each server instance counts on its own.
const MAX_PASSWORD_LENGTH = 100;
const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes
let attempts = { count: 0, lastAttempt: 0 };

// POST /api/auth/reset-password - Create the hash for a new password (requires current password).
// The password only changes once the hash is set as AUTH_PASSWORD_HASH and the app is redeployed.
export async function POST(request: NextRequest) {
  const unauthorized = requireAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const { currentPassword, newPassword, confirmPassword } = await request.json();

    // Validate input
    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { success: false, error: 'Semua field wajib diisi' },
        { status: 400 }
      );
    }

    // Validate new password strength
    if (newPassword.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Password baru minimal 8 karakter' },
        { status: 400 }
      );
    }

    // Login rejects longer passwords
    if (newPassword.length > MAX_PASSWORD_LENGTH) {
      return NextResponse.json(
        { success: false, error: `Password baru maksimal ${MAX_PASSWORD_LENGTH} karakter` },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: 'Konfirmasi password tidak sesuai' },
        { status: 400 }
      );
    }

    // Get current credentials from environment variables (mandatory for security)
    const expectedUsername = process.env.AUTH_USERNAME;
    const currentPasswordHash = process.env.AUTH_PASSWORD_HASH;
    const jwtSecret = getSessionSecret();

    // Validate that all required environment variables are set
    if (!expectedUsername || !currentPasswordHash || !jwtSecret) {
      return NextResponse.json(
        { success: false, error: 'Konfigurasi autentikasi tidak lengkap' },
        { status: 500 }
      );
    }

    const now = Date.now();
    const remaining = attempts.lastAttempt + LOCKOUT_DURATION - now;
    if (remaining <= 0) {
      attempts = { count: 0, lastAttempt: 0 };
    } else if (attempts.count >= MAX_ATTEMPTS) {
      return NextResponse.json(
        { success: false, error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(remaining / 60000)} menit.` },
        { status: 429 }
      );
    }

    // Count the attempt before the slow comparison, so parallel requests are counted too
    attempts = { count: attempts.count + 1, lastAttempt: now };

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, currentPasswordHash);
    if (!isCurrentPasswordValid) {
      return NextResponse.json(
        { success: false, error: 'Password saat ini salah' },
        { status: 401 }
      );
    }

    attempts = { count: 0, lastAttempt: 0 };

    // Generate new password hash
    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

    return NextResponse.json({
      success: true,
      message: 'Hash password baru berhasil dibuat',
      data: { newPasswordHash }
    });

  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan saat membuat hash password' },
      { status: 500 }
    );
  }
}

