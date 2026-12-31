import { NextRequest, NextResponse } from 'next/server';
import { database } from '@/lib/database-factory';
import type { Product } from '@/types';
import { requireAuth } from '@/lib/auth';

// Responses depend on the session, so never prerender them
export const dynamic = 'force-dynamic';

// PUT /api/products/[sku] - Update a product
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ sku: string }> }
) {
  const unauthorized = requireAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const { sku } = await params;
    const product: Partial<Product> = await request.json();

    const result = await database.updateProduct(sku, product);

    if (result.success) {
      return NextResponse.json(result);
    } else {
      return NextResponse.json(result, { status: 400 });
    }
  } catch (error) {
    console.error('PUT /api/products/[sku] error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update product' },
      { status: 500 }
    );
  }
}

// DELETE /api/products/[sku] - Delete a product
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ sku: string }> }
) {
  const unauthorized = requireAuth(request);
  if (unauthorized) return unauthorized;

  try {
    const { sku } = await params;

    if (!sku) {
      return NextResponse.json(
        { success: false, error: 'SKU is required' },
        { status: 400 }
      );
    }

    const result = await database.deleteProduct(sku);
    
    if (result.success) {
      return NextResponse.json(result);
    } else {
      return NextResponse.json(result, { status: 400 });
    }
  } catch (error) {
    console.error('DELETE /api/products/[sku] error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete product' },
      { status: 500 }
    );
  }
}