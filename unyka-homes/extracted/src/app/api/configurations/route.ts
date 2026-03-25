import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/configurations - Get all house configurations
export async function GET() {
  try {
    const configurations = await db.houseConfiguration.findMany({
      where: { isActive: true },
      orderBy: { containerCount: 'asc' }
    });
    
    return NextResponse.json(configurations);
  } catch (error) {
    console.error('Error fetching configurations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch configurations' },
      { status: 500 }
    );
  }
}

// POST /api/configurations - Create a new configuration
export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    const configuration = await db.houseConfiguration.create({
      data: {
        name: body.name,
        description: body.description,
        containerCount: body.containerCount,
        floors: body.floors,
        layout: body.layout,
        totalArea: body.totalArea,
        basePrice: body.basePrice,
        features: JSON.stringify(body.features),
        imageUrl: body.imageUrl,
      }
    });
    
    return NextResponse.json(configuration);
  } catch (error) {
    console.error('Error creating configuration:', error);
    return NextResponse.json(
      { error: 'Failed to create configuration' },
      { status: 500 }
    );
  }
}
