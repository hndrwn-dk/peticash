import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';

// Force Node.js runtime for this API route
export const runtime = 'nodejs';

// GET /api/auth/verify - Verify authentication token
export async function GET(request: NextRequest) {
  const user = verifyToken(request);

  if (!user) {
    return NextResponse.json(
      { success: false, error: 'Token tidak valid atau telah kedaluwarsa' },
      { status: 401 }
    );
  }

  return NextResponse.json({
    success: true,
    data: {
      username: user.username,
      exp: user.exp,
      iat: user.iat
    }
  });
}
