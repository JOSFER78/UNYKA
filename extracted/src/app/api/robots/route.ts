import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/robots - Get all robots
export async function GET() {
  try {
    const robots = await db.robot.findMany({
      orderBy: { name: 'asc' }
    });
    
    return NextResponse.json(robots);
  } catch (error) {
    console.error('Error fetching robots:', error);
    return NextResponse.json(
      { error: 'Failed to fetch robots' },
      { status: 500 }
    );
  }
}

// POST /api/robots - Create a new robot
export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    const robot = await db.robot.create({
      data: {
        name: body.name,
        model: body.model,
        serialNumber: body.serialNumber,
        status: body.status || 'idle',
        capabilities: JSON.stringify(body.capabilities || []),
        location: body.location,
      }
    });
    
    return NextResponse.json(robot);
  } catch (error) {
    console.error('Error creating robot:', error);
    return NextResponse.json(
      { error: 'Failed to create robot' },
      { status: 500 }
    );
  }
}
