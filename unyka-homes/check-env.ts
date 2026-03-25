console.log(Object.keys(process.env).filter(k => k.toLowerCase().includes('supabase') || k.toLowerCase().includes('token')));
console.log(process.env.VITE_SUPABASE_URL);
console.log(process.env.VITE_SUPABASE_ANON_KEY);
console.log(process.env.SUPABASE_SERVICE_ROLE_KEY);
console.log(process.env.SUPABASE_ACCESS_TOKEN);
