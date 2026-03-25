import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_SERVICE_KEY);

async function setup() {
    console.log("Adding designs table...");
    const { error } = await supabase.rpc('execute_sql_internal', { sql: `
CREATE TABLE IF NOT EXISTS admin_designs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES admin_projects(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  content TEXT NOT NULL,
  model TEXT,
  mode TEXT,
  tags TEXT[],
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE admin_designs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users see own designs" ON admin_designs;
CREATE POLICY "Users see own designs" ON admin_designs FOR ALL USING (project_id IN (SELECT id FROM admin_projects WHERE user_id = auth.uid()));
` });
    if (error) {
        console.warn("RPC execute_sql_internal failed (no permission?). Attempting with raw SQL via fetch if possible... no, let's just use the table if it exists or manually tell user.");
        console.error(error.message);
    } else {
        console.log("Designs table added.");
    }
}
setup();
