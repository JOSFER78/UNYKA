import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ccgfbfynklnriepqxjjp.supabase.co';
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNjZ2ZiZnlua2xucmllcHF4ampwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NDI3NDY1MiwiZXhwIjoyMDg5ODUwNjUyfQ.X70cG-uHAIB8MjnGlj_C5elHeXGatHiYRJ45DhpP4nw';

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function checkStorage() {
  console.log('--- COMPROBANDO STORAGE ---');
  
  // 1. Listar buckets
  const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
  
  if (bucketsError) {
    console.error('❌ Error listando buckets:', bucketsError.message);
    return;
  }

  console.log('Buckets encontrados:', buckets.map(b => b.name));

  // 2. Listar archivos en cada bucket
  for (const bucket of buckets) {
    console.log(`\nArchivos en bucket "${bucket.name}":`);
    
    // Función recursiva para listar carpetas
    async function listFiles(path = '') {
      const { data: files, error: filesError } = await supabase.storage.from(bucket.name).list(path);
      
      if (filesError) {
        console.error(`❌ Error listando archivos en ${bucket.name}/${path}:`, filesError.message);
        return;
      }

      for (const file of files) {
        if (file.id === null) {
          // Es una carpeta
          console.log(`[Carpeta] ${path}${file.name}/`);
          await listFiles(`${path}${file.name}/`);
        } else {
          // Es un archivo
          console.log(`- ${path}${file.name}`);
        }
      }
    }

    await listFiles();
  }
}

checkStorage();
