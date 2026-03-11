import { createClient, SupabaseClient } from '@supabase/supabase-js';

const createSupabaseClient = (): SupabaseClient | null => {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseAnonKey) {
        return createClient(supabaseUrl, supabaseAnonKey);
    }
    
    console.warn("Supabase environment variables (SUPABASE_URL, SUPABASE_ANON_KEY) not set. Template saving/loading will be disabled.");
    return null;
}

export const supabase = createSupabaseClient();