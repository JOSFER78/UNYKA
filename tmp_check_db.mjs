import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_SERVICE_KEY);

async function check() {
    console.log("Checking Supabase tables for project:", process.env.VITE_SUPABASE_URL);
    
    const { data: pCount, error: pErr } = await supabase.from('admin_projects').select('count', { count: 'exact' });
    console.log("Projects count:", pCount?.[0]?.count || 0, pErr?.message || '');

    const { data: dCount, error: dErr } = await supabase.from('admin_agent_docs').select('count', { count: 'exact' });
    console.log("Docs count:", dCount?.[0]?.count || 0, dErr?.message || '');

    const { data: mCount, error: mErr } = await supabase.from('admin_chat_messages').select('count', { count: 'exact' });
    console.log("Chat Messages count:", mCount?.[0]?.count || 0, mErr?.message || '');

    const { data: files, error: fErr } = await supabase.storage.from('context_files').list();
    console.log("Context Files count:", files?.length || 0, fErr?.message || '');
}

check();
