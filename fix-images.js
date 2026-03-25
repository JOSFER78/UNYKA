import fs from 'fs';

let seedCounter = 0;
function replaceWithUniqueSeed(match) {
  seedCounter++;
  return `https://picsum.photos/seed/house${seedCounter}/800/600`;
}

let content = fs.readFileSync('src/App.tsx', 'utf8');
content = content.replace(/https:\/\/picsum\.photos\/seed\/house\/800\/600/g, replaceWithUniqueSeed);
fs.writeFileSync('src/App.tsx', content);

let catalogContent = fs.readFileSync('src/components/catalog-section.tsx', 'utf8');
catalogContent = catalogContent.replace(/https:\/\/picsum\.photos\/seed\/house\/800\/600/g, replaceWithUniqueSeed);
fs.writeFileSync('src/components/catalog-section.tsx', catalogContent);
