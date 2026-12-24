import { NextRequest, NextResponse } from 'next/server';
import { database } from '@/lib/database-factory';
import { requireAuth } from '@/lib/auth';

// Responses depend on the session, so never prerender them
export const dynamic = 'force-dynamic';

// GET /api/reports/[periode] - Generate monthly report
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ periode: string }> }
) {
  const unauthorized = requireAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const { periode } = await params;
    
    // Validate periode format (YYYY-MM)
    const periodeRegex = /^\d{4}-\d{2}$/;
    if (!periodeRegex.test(periode)) {
      return NextResponse.json(
        { success: false, error: 'Invalid periode format. Use YYYY-MM' },
        { status: 400 }
      );
    }

    const result = await database.generateMonthlyReport(periode);
    
    if (result.success) {
      return NextResponse.json(result);
    } else {
      // Return 200 with error message instead of 404 for no data
      return NextResponse.json(result, { status: 200 });
    }
  } catch (error) {
    console.error('GET /api/reports/[periode] error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate report' },
      { status: 500 }
    );
  }
}