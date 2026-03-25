import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Generate order number
function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `UNY-${timestamp}-${random}`;
}

// GET /api/orders - Get all orders
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const customerId = searchParams.get('customerId');
    
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (customerId) where.customerId = customerId;
    
    const orders = await db.order.findMany({
      where,
      include: {
        customer: true,
        configuration: true,
        productionPhases: {
          orderBy: { phaseNumber: 'asc' }
        },
        transportLogs: true,
      },
      orderBy: { createdAt: 'desc' }
    });
    
    return NextResponse.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}

// POST /api/orders - Create a new order
export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Create or find customer
    let customer = await db.customer.findUnique({
      where: { email: body.customer.email }
    });
    
    if (!customer) {
      customer = await db.customer.create({
        data: {
          email: body.customer.email,
          name: body.customer.name,
          phone: body.customer.phone,
          address: body.customer.address,
          city: body.customer.city,
          postalCode: body.customer.postalCode,
        }
      });
    }
    
    // Find or create configuration
    let configuration = await db.houseConfiguration.findFirst({
      where: { name: body.configuration.name }
    });
    
    if (!configuration) {
      configuration = await db.houseConfiguration.create({
        data: {
          name: body.configuration.name,
          description: body.configuration.description || '',
          containerCount: body.configuration.containerCount,
          floors: body.configuration.floors || 1,
          layout: body.configuration.layout || 'linear',
          totalArea: body.configuration.containerCount * 30,
          basePrice: body.configuration.containerCount * 9999,
          features: JSON.stringify(body.configuration.features || []),
          imageUrl: body.configuration.imageUrl,
        }
      });
    }
    
    // Calculate total price
    const basePrice = configuration.basePrice;
    const optionsPrice = body.customOptions?.reduce(
      (sum: number, opt: { price: number }) => sum + opt.price, 
      0
    ) || 0;
    const totalPrice = basePrice + optionsPrice;
    
    // Calculate estimated delivery (4-6 weeks from now)
    const estimatedDelivery = new Date();
    estimatedDelivery.setDate(estimatedDelivery.getDate() + 42);
    
    // Create order
    const order = await db.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        customerId: customer.id,
        configurationId: configuration.id,
        customOptions: JSON.stringify(body.customOptions || []),
        totalPrice,
        status: 'pending',
        currentPhase: 1,
        estimatedDelivery,
        deliveryAddress: body.delivery.address || customer.address || '',
        deliveryCity: body.delivery.city || customer.city || '',
        deliveryPostalCode: body.delivery.postalCode || customer.postalCode || '',
        notes: body.notes,
      }
    });
    
    // Create production phases
    const phases = [
      { phaseNumber: 1, phaseName: 'Recepción Contenedor', description: 'Inspección y preparación del contenedor usado', robotAssigned: 'Unitree A1' },
      { phaseNumber: 2, phaseName: 'Corte Estructural', description: 'Corte de ventanas y puertas según diseño', robotAssigned: 'Unitree A2' },
      { phaseNumber: 3, phaseName: 'Instalación Ventanas', description: 'Montaje de carpintería y vidrio', robotAssigned: 'Unitree A3' },
      { phaseNumber: 4, phaseName: 'Forro Exterior', description: 'Instalación de fachada ventilada', robotAssigned: 'Unitree A4' },
      { phaseNumber: 5, phaseName: 'Forro Interior', description: 'Pladur, aislamiento y acabados', robotAssigned: 'Unitree A5' },
      { phaseNumber: 6, phaseName: 'Instalaciones', description: 'Electricidad, fontanería y climatización', robotAssigned: 'Unitree A6' },
    ];
    
    await db.productionPhase.createMany({
      data: phases.map(phase => ({
        orderId: order.id,
        ...phase,
        status: 'pending',
      }))
    });
    
    // Create transport log
    await db.transportLog.create({
      data: {
        orderId: order.id,
        containerCount: configuration.containerCount,
        status: 'scheduled',
      }
    });
    
    return NextResponse.json({
      success: true,
      order: {
        ...order,
        orderNumber: order.orderNumber,
      }
    });
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    );
  }
}
