import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/orders/[id] - Get a specific order with full details
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const order = await db.order.findUnique({
      where: { id },
      include: {
        customer: true,
        configuration: true,
        productionPhases: {
          orderBy: { phaseNumber: 'asc' }
        },
        orderMaterials: true,
        transportLogs: true,
      }
    });
    
    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }
    
    // Parse JSON fields
    const response = {
      ...order,
      features: order.configuration ? JSON.parse(order.configuration.features) : [],
      customOptions: order.customOptions ? JSON.parse(order.customOptions) : [],
    };
    
    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching order:', error);
    return NextResponse.json(
      { error: 'Failed to fetch order' },
      { status: 500 }
    );
  }
}

// PATCH /api/orders/[id] - Update order status
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    const updateData: Record<string, unknown> = {};
    
    if (body.status) updateData.status = body.status;
    if (body.currentPhase) updateData.currentPhase = body.currentPhase;
    if (body.notes) updateData.notes = body.notes;
    
    const order = await db.order.update({
      where: { id },
      data: updateData
    });
    
    return NextResponse.json(order);
  } catch (error) {
    console.error('Error updating order:', error);
    return NextResponse.json(
      { error: 'Failed to update order' },
      { status: 500 }
    );
  }
}
