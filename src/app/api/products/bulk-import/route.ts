import { NextRequest, NextResponse } from 'next/server';
import { database } from '@/lib/database-factory';
import { requireAuth } from '@/lib/auth';

// Responses depend on the session, so never prerender them
export const dynamic = 'force-dynamic';

// POST /api/products/bulk-import - Bulk import products from CSV
export async function POST(request: NextRequest) {
  const unauthorized = requireAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const { csvText } = await request.json();
    
    if (!csvText || typeof csvText !== 'string') {
      return NextResponse.json(
        { success: false, error: 'CSV text is required' },
        { status: 400 }
      );
    }

    const result = await database.bulkImportProducts(csvText);
    
    if (result.success) {
      return NextResponse.json(result);
    } else {
      return NextResponse.json(result, { status: 400 });
    }
  } catch (error) {
    console.error('POST /api/products/bulk-import error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to import products' },
      { status: 500 }
    );
  }
}