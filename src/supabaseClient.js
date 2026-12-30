import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'App configuration is missing. Please contact your administrator.'
  );
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '');
export const TABLE_NAME = 'Orders';
