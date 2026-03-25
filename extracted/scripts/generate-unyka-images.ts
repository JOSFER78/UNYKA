import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';
import path from 'path';

const OUTPUT_DIR = './public/images/models';

const MODELS = [
  {
    name: 'one-terra',
    prompt: 'Modern tiny house made from shipping container, 30 square meters, Scandinavian design with wood cladding, large panoramic windows, minimalist architecture, sitting in a green meadow with trees, golden hour lighting, photorealistic, architectural photography, high quality'
  },
  {
    name: 'two-linea',
    prompt: 'Modern prefab house made from two shipping containers side by side, 60 square meters, contemporary design with black wood exterior and large windows, single story, beautiful garden setting, afternoon sunlight, architectural photography, high quality, realistic'
  },
  {
    name: 'two-altus',
    prompt: 'Modern two-story house made from two stacked shipping containers, 60 square meters, contemporary design with balcony on second floor, vertical layout, modern facade with wood and metal panels, beautiful landscape, architectural photography, high quality'
  },
  {
    name: 'three-vertice',
    prompt: 'Modern L-shaped house made from three shipping containers, 90 square meters, creates a natural patio courtyard, contemporary architecture, wood and glass exterior, lush garden, modern landscaping, architectural photography, high quality'
  },
  {
    name: 'four-quadra',
    prompt: 'Modern two-story family house made from four shipping containers, 120 square meters, contemporary design with rooftop terrace, large windows, modern facade with vertical wood slats and dark panels, beautiful suburban setting, architectural photography, high quality'
  },
  {
    name: 'six-grand',
    prompt: 'Luxury modern mansion made from six shipping containers, 180 square meters, multi-level contemporary architecture, stunning modern design with glass walls, rooftop deck, swimming pool, premium materials, architectural photography, high quality'
  }
];

const ADDITIONAL_IMAGES = [
  {
    name: 'hero-house',
    prompt: 'Futuristic modern eco house made from converted shipping containers, sustainable architecture with solar panels, green roof, large glass windows, sunset lighting, beautiful mountain landscape background, architectural visualization, photorealistic, high quality'
  },
  {
    name: 'interior-modern',
    prompt: 'Modern minimalist interior of a shipping container home, open concept living room with kitchen, large windows, white walls with wood accents, Scandinavian design, bright natural lighting, high quality photography'
  },
  {
    name: 'factory-robots',
    prompt: 'High-tech automated factory with humanoid robots working on assembly line, manufacturing modular homes, futuristic industrial setting, blue LED lights, clean modern facility, high quality render'
  },
  {
    name: 'container-transport',
    prompt: 'Modern truck transporting a converted shipping container tiny house on a scenic road, beautiful landscape, professional photography, high quality'
  }
];

async function generateImages() {
  console.log('Initializing Z-AI...');
  const zai = await ZAI.create();

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  console.log('Generating model images...');
  
  for (const model of MODELS) {
    const outputPath = path.join(OUTPUT_DIR, `${model.name}.png`);
    
    if (fs.existsSync(outputPath)) {
      console.log(`✓ ${model.name} already exists, skipping...`);
      continue;
    }

    try {
      console.log(`Generating ${model.name}...`);
      const response = await zai.images.generations.create({
        prompt: model.prompt,
        size: '1344x768'
      });

      const imageBase64 = response.data[0].base64;
      const buffer = Buffer.from(imageBase64, 'base64');
      fs.writeFileSync(outputPath, buffer);
      console.log(`✓ Generated ${model.name}`);
    } catch (error) {
      console.error(`✗ Failed to generate ${model.name}:`, error);
    }
  }

  console.log('\nGenerating additional images...');
  
  for (const img of ADDITIONAL_IMAGES) {
    const outputPath = path.join(OUTPUT_DIR, `${img.name}.png`);
    
    if (fs.existsSync(outputPath)) {
      console.log(`✓ ${img.name} already exists, skipping...`);
      continue;
    }

    try {
      console.log(`Generating ${img.name}...`);
      const response = await zai.images.generations.create({
        prompt: img.prompt,
        size: '1344x768'
      });

      const imageBase64 = response.data[0].base64;
      const buffer = Buffer.from(imageBase64, 'base64');
      fs.writeFileSync(outputPath, buffer);
      console.log(`✓ Generated ${img.name}`);
    } catch (error) {
      console.error(`✗ Failed to generate ${img.name}:`, error);
    }
  }

  console.log('\n✓ Image generation complete!');
}

generateImages().catch(console.error);
