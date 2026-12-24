import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';

// Force Node.js runtime for this API route
export const runtime = 'nodejs';
import jwt from 'jsonwebtoken';
import { requireAuth } from '@/lib/auth';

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

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: 'Konfirmasi password tidak sesuai' },
        { status: 400 }
      );
    }

    // Get current credentials from environment variables (mandatory for security)
    const expectedUsername = process.env.AUTH_USERNAME;
    const currentPasswordHash = process.env.AUTH_PASSWORD_HASH;
    const jwtSecret = process.env.JWT_SECRET;

    // Validate that all required environment variables are set
    if (!expectedUsername || !currentPasswordHash || !jwtSecret) {
      return NextResponse.json(
        { success: false, error: 'Konfigurasi autentikasi tidak lengkap' },
        { status: 500 }
      );
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, currentPasswordHash);
    if (!isCurrentPasswordValid) {
      return NextResponse.json(
        { success: false, error: 'Password saat ini salah' },
        { status: 401 }
      );
    }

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

