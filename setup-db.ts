import pg from 'pg';
const { Client } = pg;

const connectionString = 'postgresql://postgres.ccgfbfynklnriepqxjjp:hVxzQ9mfihuFOjRK@aws-1-eu-west-1.pooler.supabase.com:6543/postgres';

const client = new Client({
  connectionString,
  ssl: { rejectUnauthorized: false } // Supabase requiere SSL
});

async function setup() {
  try {
    await client.connect();
    console.log('✅ Conectado a la base de datos PostgreSQL de Supabase.');

    const sql = `
      -- 1. Crear la tabla de presupuestos
      CREATE TABLE IF NOT EXISTS leads (
          id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
          created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
          name text NOT NULL,
          email text NOT NULL,
          phone text,
          message text,
          model_id text,
          variant_id text,
          price numeric
      );

      -- 2. Habilitar seguridad
      ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

      -- Limpiar políticas anteriores por si acaso
      DROP POLICY IF EXISTS "Permitir insertar leads a todos" ON leads;
      DROP POLICY IF EXISTS "Permitir leer leads solo al admin" ON leads;
      DROP POLICY IF EXISTS "Permitir borrar leads solo al admin" ON leads;

      -- 3. Crear las reglas de acceso
      CREATE POLICY "Permitir insertar leads a todos" ON leads FOR INSERT TO public WITH CHECK (true);
      CREATE POLICY "Permitir leer leads solo al admin" ON leads FOR SELECT TO authenticated USING (auth.jwt() ->> 'email' = 'josferestudio@gmail.com');
      CREATE POLICY "Permitir borrar leads solo al admin" ON leads FOR DELETE TO authenticated USING (auth.jwt() ->> 'email' = 'josferestudio@gmail.com');
    `;

    await client.query(sql);
    console.log('✅ Tabla "leads" y políticas de seguridad (RLS) creadas correctamente.');
  } catch (err) {
    console.error('❌ Error ejecutando SQL:', err);
  } finally {
    await client.end();
  }
}

setup();
