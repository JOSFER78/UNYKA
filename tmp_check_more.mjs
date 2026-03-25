import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_SERVICE_KEY);

async function check() {
    console.log("Projects and Users Check...");
    const { data: users, error: uErr } = await supabase.auth.admin.listUsers();
    console.log("Registered Users:", users?.users?.map(u => ({ id: u.id, email: u.email })) || [], uErr?.message || '');

    const { data: projects, error: pErr } = await supabase.from('admin_projects').select('id, name, user_id');
    console.log("DB Projects:", projects || [], pErr?.message || '');
}

check();
