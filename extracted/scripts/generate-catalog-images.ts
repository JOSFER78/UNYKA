import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';
import path from 'path';

const OUTPUT_DIR = './public/images/catalog';

// 6 Modelos UNYKA One Terra con diferentes configuraciones
const MODELS = [
  {
    id: 'loft-solaris',
    name: 'One Terra Loft Solaris',
    description: 'Espacio diáfano con luz natural máxima',
    roofType: 'Plano con terraza solar',
    layout: 'Loft abierto',
    rooms: { bedrooms: 0, bathrooms: 1, kitchen: 'abierta', living: true },
    floorplan: 'Modern architectural floor plan of a 40ft shipping container home, 12.19m x 2.44m, open loft layout, no interior walls, bathroom at one end, open kitchen and living area, large windows, minimalist design, professional architectural drawing, black lines on cream background, dimensions in meters, top view, high quality',
  },
  {
    id: 'harmony-verde',
    name: 'One Terra Harmony Verde',
    description: 'Ecológico con techo jardín',
    roofType: 'Techo verde (jardín)',
    layout: '1 Habitación',
    rooms: { bedrooms: 1, bathrooms: 1, kitchen: 'americana', living: true },
    floorplan: 'Modern architectural floor plan of a 40ft shipping container home, 12.19m x 2.44m, one bedroom layout, bedroom at one end with window, bathroom next to bedroom, open kitchen and living area, sliding door to terrace, green roof indicated, professional architectural drawing, black lines on cream background, dimensions in meters, top view, high quality',
  },
  {
    id: 'family-compact',
    name: 'One Terra Family Compact',
    description: 'Dos mini habitaciones para familias',
    roofType: 'Inclinado moderno',
    layout: '2 Mini Habitaciones',
    rooms: { bedrooms: 2, bathrooms: 1, kitchen: 'compacta', living: true },
    floorplan: 'Modern architectural floor plan of a 40ft shipping container home, 12.19m x 2.44m, two small bedrooms layout, bedrooms at both ends, central bathroom, compact kitchen and living in middle, bunk beds indicated, professional architectural drawing, black lines on cream background, dimensions in meters, top view, high quality',
  },
  {
    id: 'studio-panorama',
    name: 'One Terra Studio Panorama',
    description: 'Vistas panorámicas con fachada acristalada',
    roofType: 'Plano con cubierta',
    layout: 'Estudio creativo',
    rooms: { bedrooms: 0, bathrooms: 1, kitchen: 'integrada', living: true },
    floorplan: 'Modern architectural floor plan of a 40ft shipping container home, 12.19m x 2.44m, studio layout with workspace, bathroom at back, full glass front facade indicated, open creative space, desk area, professional architectural drawing, black lines on cream background, dimensions in meters, top view, high quality',
  },
  {
    id: 'duo-balcon',
    name: 'One Terra Duo Balcón',
    description: 'Con balcón y espacios definidos',
    roofType: 'Plano con balcón',
    layout: '1 Habitación Premium',
    rooms: { bedrooms: 1, bathrooms: 1, kitchen: 'independiente', living: true },
    floorplan: 'Modern architectural floor plan of a 40ft shipping container home, 12.19m x 2.44m, one bedroom premium layout, bedroom with balcony access, separate kitchen, bathroom with shower, living room with balcony, professional architectural drawing, black lines on cream background, dimensions in meters, top view, high quality',
  },
  {
    id: 'adapt-access',
    name: 'One Terra Adapt Access',
    description: 'Accesible y funcional',
    roofType: 'Plano accesible',
    layout: 'Accesible PMR',
    rooms: { bedrooms: 1, bathrooms: 1, kitchen: 'adaptada', living: true },
    floorplan: 'Modern architectural floor plan of a 40ft shipping container home, 12.19m x 2.44m, accessible layout for wheelchair users, wider doorways, accessible bathroom with turning radius, bedroom with space for mobility, kitchen with lower counters, professional architectural drawing, black lines on cream background, dimensions in meters, top view, high quality',
  },
];

// Interior renders
const INTERIORS = [
  {
    id: 'loft-solaris-interior',
    prompt: 'Photorealistic interior of a modern shipping container tiny home, open loft layout, 30sqm, large panoramic windows, natural light flooding in, minimalist Scandinavian design, white walls with light wood accents, compact kitchen, sleeping loft above, bathroom hidden behind partition, bright and airy atmosphere, professional architectural photography, high quality',
  },
  {
    id: 'harmony-verde-interior',
    prompt: 'Photorealistic interior of a modern shipping container tiny home, one bedroom layout, 30sqm, bedroom with green view through window, eco-friendly materials, bamboo flooring, plants inside, cozy bedroom with reading nook, modern bathroom with rain shower, compact kitchen with breakfast bar, warm natural tones, professional architectural photography, high quality',
  },
  {
    id: 'family-compact-interior',
    prompt: 'Photorealistic interior of a modern shipping container tiny home, two small bedrooms layout, 30sqm, bunk beds in children room, clever storage solutions, bright colorful accents, family-friendly design, fold-down table, multifunctional furniture, compact bathroom, professional architectural photography, high quality',
  },
  {
    id: 'studio-panorama-interior',
    prompt: 'Photorealistic interior of a modern shipping container tiny home, creative studio layout, 30sqm, full glass front facade, workspace with desk, gallery white walls, artist studio feel, large windows overlooking nature, high ceilings, modern minimalist, professional architectural photography, high quality',
  },
  {
    id: 'duo-balcon-interior',
    prompt: 'Photorealistic interior of a modern shipping container tiny home, one bedroom premium, 30sqm, bedroom opening to private balcony, sliding glass doors, luxury finishes, separate kitchen with island, modern bathroom, elegant lighting, evening ambiance, professional architectural photography, high quality',
  },
  {
    id: 'adapt-access-interior',
    prompt: 'Photorealistic interior of a modern shipping container tiny home, accessible layout, 30sqm, wider doorways, accessible bathroom with grab bars, lower kitchen counters, wheelchair turning space, modern functional design, light colors, easy navigation, professional architectural photography, high quality',
  },
];

async function generateImages() {
  console.log('Initializing Z-AI...');
  const zai = await ZAI.create();

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // Generate floorplans
  console.log('\n📐 Generating floorplans...');
  for (const model of MODELS) {
    const outputPath = path.join(OUTPUT_DIR, `floorplan-${model.id}.png`);
    
    if (fs.existsSync(outputPath)) {
      console.log(`✓ ${model.id} floorplan already exists, skipping...`);
      continue;
    }

    try {
      console.log(`Generating floorplan for ${model.name}...`);
      const response = await zai.images.generations.create({
        prompt: model.floorplan,
        size: '1344x768'
      });

      const imageBase64 = response.data[0].base64;
      const buffer = Buffer.from(imageBase64, 'base64');
      fs.writeFileSync(outputPath, buffer);
      console.log(`✓ Generated floorplan for ${model.id}`);
    } catch (error) {
      console.error(`✗ Failed to generate floorplan for ${model.id}:`, error);
    }
  }

  // Generate interior renders
  console.log('\n🏠 Generating interior renders...');
  for (const interior of INTERIORS) {
    const outputPath = path.join(OUTPUT_DIR, `${interior.id}.png`);
    
    if (fs.existsSync(outputPath)) {
      console.log(`✓ ${interior.id} already exists, skipping...`);
      continue;
    }

    try {
      console.log(`Generating interior for ${interior.id}...`);
      const response = await zai.images.generations.create({
        prompt: interior.prompt,
        size: '1344x768'
      });

      const imageBase64 = response.data[0].base64;
      const buffer = Buffer.from(imageBase64, 'base64');
      fs.writeFileSync(outputPath, buffer);
      console.log(`✓ Generated ${interior.id}`);
    } catch (error) {
      console.error(`✗ Failed to generate ${interior.id}:`, error);
    }
  }

  console.log('\n✓ Image generation complete!');
}

generateImages().catch(console.error);
