import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/seed - Initialize database with default data
export async function POST() {
  try {
    // Create house configurations
    const configurations = [
      {
        name: 'UNYKA One Terra',
        description: 'El modelo de entrada. Perfecto para parejas, turismo rural o anexos.',
        containerCount: 1,
        floors: 1,
        layout: 'linear',
        totalArea: 30,
        basePrice: 9999,
        features: ['Studio abierto', 'Cocina americana', 'Baño completo', 'Ideal para anexos'],
        imageUrl: '/images/models/one-terra.png',
      },
      {
        name: 'UNYKA Two Linea',
        description: 'Casa completa de una planta con distribución inteligente.',
        containerCount: 2,
        floors: 1,
        layout: 'linear',
        totalArea: 60,
        basePrice: 19998,
        features: ['2 habitaciones', 'Cocina completa', 'Baño completo', 'Sala de estar'],
        imageUrl: '/images/models/two-linea.png',
      },
      {
        name: 'UNYKA Two Altus',
        description: 'Ideal para terrenos estrechos. Distribución vertical con terraza.',
        containerCount: 2,
        floors: 2,
        layout: 'stacked',
        totalArea: 60,
        basePrice: 21998,
        features: ['2 plantas', 'Balcón terraza', 'Dormitorio principal arriba', 'Cocina y salón abajo'],
        imageUrl: '/images/models/two-altus.png',
      },
      {
        name: 'UNYKA Three Vértice',
        description: 'Crea un patio interior natural. Perfecta para disfrutar del exterior.',
        containerCount: 3,
        floors: 1,
        layout: 'l-shape',
        totalArea: 90,
        basePrice: 29997,
        features: ['Forma en L', 'Patio interior', '3 habitaciones', 'Garaje opcional'],
        imageUrl: '/images/models/three-vertice.png',
      },
      {
        name: 'UNYKA Four Quadra',
        description: 'La casa familiar estándar. Espacio para todos.',
        containerCount: 4,
        floors: 2,
        layout: 'stacked',
        totalArea: 120,
        basePrice: 39996,
        features: ['2 plantas', '3-4 habitaciones', 'Terraza cubierta', 'Trastero'],
        imageUrl: '/images/models/four-quadra.png',
      },
      {
        name: 'UNYKA Six Grand',
        description: 'La mansión modular premium. Espacio ilimitado.',
        containerCount: 6,
        floors: 2,
        layout: 'custom',
        totalArea: 180,
        basePrice: 59994,
        features: ['Múltiples configuraciones', 'Piscina opcional', 'Domótica incluida', 'Lujo premium'],
        imageUrl: '/images/models/six-grand.png',
      },
    ];
    
    for (const config of configurations) {
      await db.houseConfiguration.upsert({
        where: { name: config.name },
        update: {},
        create: {
          name: config.name,
          description: config.description,
          containerCount: config.containerCount,
          floors: config.floors,
          layout: config.layout,
          totalArea: config.totalArea,
          basePrice: config.basePrice,
          features: JSON.stringify(config.features),
          imageUrl: config.imageUrl,
        }
      });
    }
    
    // Create robots
    const robots = [
      {
        name: 'Unitree A1',
        model: 'Unitree H1',
        serialNumber: 'UT-H1-001',
        status: 'working',
        currentTask: 'Recepción de contenedores',
        capabilities: ['lifting', 'inspection', 'transport'],
        location: 'Zona A - Recepción',
      },
      {
        name: 'Unitree A2',
        model: 'Unitree G1',
        serialNumber: 'UT-G1-002',
        status: 'working',
        currentTask: 'Corte estructural',
        capabilities: ['cutting', 'welding', 'measuring'],
        location: 'Zona B - Corte',
      },
      {
        name: 'Unitree A3',
        model: 'Unitree G1',
        serialNumber: 'UT-G1-003',
        status: 'idle',
        currentTask: null,
        capabilities: ['assembly', 'glazing', 'sealing'],
        location: 'Zona C - Ventanas',
      },
      {
        name: 'Unitree A4',
        model: 'Unitree H1',
        serialNumber: 'UT-H1-004',
        status: 'idle',
        currentTask: null,
        capabilities: ['cladding', 'insulation', 'paneling'],
        location: 'Zona D - Fachada',
      },
      {
        name: 'Unitree A5',
        model: 'Unitree G1',
        serialNumber: 'UT-G1-005',
        status: 'maintenance',
        currentTask: null,
        capabilities: ['drywall', 'painting', 'finishing'],
        location: 'Zona E - Interior',
      },
      {
        name: 'Unitree A6',
        model: 'Unitree H1',
        serialNumber: 'UT-H1-006',
        status: 'idle',
        currentTask: null,
        capabilities: ['electrical', 'plumbing', 'hvac'],
        location: 'Zona F - Instalaciones',
      },
    ];
    
    for (const robot of robots) {
      await db.robot.upsert({
        where: { serialNumber: robot.serialNumber },
        update: {},
        create: {
          name: robot.name,
          model: robot.model,
          serialNumber: robot.serialNumber,
          status: robot.status,
          currentTask: robot.currentTask,
          capabilities: JSON.stringify(robot.capabilities),
          location: robot.location,
        }
      });
    }
    
    // Create system agents
    const agents = [
      { name: 'Agente Producción', type: 'planner', status: 'active' },
      { name: 'Agente Logística', type: 'logistics', status: 'active' },
      { name: 'Agente Almacén', type: 'coordinator', status: 'active' },
      { name: 'Agente Pedidos', type: 'coordinator', status: 'active' },
      { name: 'Agente Calidad', type: 'quality', status: 'active' },
    ];
    
    for (const agent of agents) {
      await db.systemAgent.upsert({
        where: { name: agent.name },
        update: {},
        create: agent
      });
    }
    
    // Create materials
    const materials = [
      { name: 'Aislamiento Lana de Roca', category: 'insulation', unit: 'm²', unitPrice: 15, stockQuantity: 500 },
      { name: 'Pladur 13mm', category: 'finishing', unit: 'placa', unitPrice: 8, stockQuantity: 300 },
      { name: 'Cable Eléctrico 2.5mm', category: 'electrical', unit: 'm', unitPrice: 0.5, stockQuantity: 2000 },
      { name: 'Tubería PPR 20mm', category: 'plumbing', unit: 'm', unitPrice: 3, stockQuantity: 500 },
      { name: 'Ventana Aluminio 120x100', category: 'finishing', unit: 'unidad', unitPrice: 350, stockQuantity: 50 },
      { name: 'Puerta Interior', category: 'finishing', unit: 'unidad', unitPrice: 200, stockQuantity: 30 },
      { name: 'Suelo Laminado', category: 'finishing', unit: 'm²', unitPrice: 18, stockQuantity: 400 },
      { name: 'Fachada Madera Tratada', category: 'exterior', unit: 'm²', unitPrice: 45, stockQuantity: 200 },
    ];
    
    for (const material of materials) {
      await db.material.upsert({
        where: { name: material.name },
        update: {},
        create: material
      });
    }
    
    return NextResponse.json({
      success: true,
      message: 'Database seeded successfully',
      data: {
        configurations: configurations.length,
        robots: robots.length,
        agents: agents.length,
        materials: materials.length,
      }
    });
  } catch (error) {
    console.error('Error seeding database:', error);
    return NextResponse.json(
      { error: 'Failed to seed database' },
      { status: 500 }
    );
  }
}
