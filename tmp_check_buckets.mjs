import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_SERVICE_KEY);

async function check() {
    console.log("Checking storage buckets...");
    const { data, error } = await supabase.storage.listBuckets();
    console.log("Buckets:", data || [], error?.message || '');
}

check();
