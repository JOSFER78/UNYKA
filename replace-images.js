import fs from 'fs';
import path from 'path';

const BASE_URL = 'https://ccgfbfynklnriepqxjjp.supabase.co/storage/v1/object/public/webasset';

const replacements = {
  '/catalog/floorplan-loft-solaris.png': `${BASE_URL}/floorplan-loft-solaris.png`,
  '/catalog/floorplan-harmony-verde.png': `${BASE_URL}/floorplan-harmony-verde.png`,
  '/catalog/floorplan-family-compact.png': `${BASE_URL}/floorplan-family-compact.png`,
  '/catalog/floorplan-studio-panorama.png': `${BASE_URL}/floorplan-studio-panorama.png`,
  '/catalog/floorplan-duo-balcon.png': `${BASE_URL}/floorplan-duo-balcon.png`,
  '/catalog/floorplan-adapt-access.png': `${BASE_URL}/floorplan-adapt-access.png`,
  '/models/two-linea.png': `${BASE_URL}/two-linea.png`,
  '/models/two-altus.png': `${BASE_URL}/two-altus.png`,
  '/models/three-vertice.png': `${BASE_URL}/three-vertice.png`,
  '/models/four-quadra.png': `${BASE_URL}/four-quadra.png`,
  '/models/six-grand.png': `${BASE_URL}/six-grand.png`,
  '/catalog/loft-solaris-interior.png': `${BASE_URL}/loft-solaris-interior.png`,
  '/catalog/harmony-verde-interior.png': `${BASE_URL}/harmony-verde-interior.png`,
  '/catalog/family-compact-interior.png': `${BASE_URL}/family-compact-interior.png`,
  '/catalog/studio-panorama-interior.png': `${BASE_URL}/studio-panorama-interior.png`,
  '/catalog/duo-balcon-interior.png': `${BASE_URL}/duo-balcon-interior.png`,
  '/catalog/adapt-access-interior.png': `${BASE_URL}/interior-modern.png`,
  '/models/one-terra.png': `${BASE_URL}/one-terra.png`,
  '/models/interior-modern.png': `${BASE_URL}/interior-modern.png`,
  '/models/hero-house.png': `${BASE_URL}/hero-house.png`,
  '/process/factory-interior.png': `${BASE_URL}/factory-interior.png`
};

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  for (const [localPath, remoteUrl] of Object.entries(replacements)) {
    if (content.includes(localPath)) {
      content = content.split(localPath).join(remoteUrl);
      modified = true;
    }
  }

  if (modified) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✅ Updated ${filePath}`);
  }
}

processFile('./src/App.tsx');
processFile('./src/components/catalog-section.tsx');
