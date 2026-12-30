import { NextRequest, NextResponse } from 'next/server';
import { database } from '@/lib/database-factory';
import type { Product } from '@/types';
import { requireAuth } from '@/lib/auth';

// Responses depend on the session, so never prerender them
export const dynamic = 'force-dynamic';

// GET /api/products - List/search products
export async function GET(request: NextRequest) {
  const unauthorized = requireAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || undefined;
    const barcode = searchParams.get('barcode') || undefined;

    const products = await database.getProducts(q, barcode);
    
    return NextResponse.json({
      success: true,
      data: products
    });
  } catch (error) {
    console.error('GET /api/products error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}

// POST /api/products - Create a product; an existing SKU is an error
export async function POST(request: NextRequest) {
  const unauthorized = requireAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const product: Product = await request.json();
    
    const result = await database.addProduct(product);
    
    if (result.success) {
      return NextResponse.json(result);
    } else {
      return NextResponse.json(result, { status: 400 });
    }
  } catch (error) {
    console.error('POST /api/products error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to save product' },
      { status: 500 }
    );
  }
}