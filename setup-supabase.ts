import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ccgfbfynklnriepqxjjp.supabase.co';
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNjZ2ZiZnlua2xucmllcHF4ampwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NDI3NDY1MiwiZXhwIjoyMDg5ODUwNjUyfQ.X70cG-uHAIB8MjnGlj_C5elHeXGatHiYRJ45DhpP4nw';

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function setup() {
  console.log('--- SETUP INICIADO ---');
  
  // 1. Confirmar usuario administrador
  console.log('1. Confirmando usuario administrador...');
  const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
  
  if (users) {
    const targetUser = users.find(u => u.email === 'josferestudio@gmail.com');
    if (targetUser) {
      const { error: updateError } = await supabase.auth.admin.updateUserById(targetUser.id, { email_confirm: true });
      if (updateError) {
        console.error('❌ Error confirmando usuario:', updateError.message);
      } else {
        console.log('✅ Usuario confirmado exitosamente.');
      }
    } else {
      console.log('❌ No se encontró el usuario en la lista.');
    }
  }
}

setup();
