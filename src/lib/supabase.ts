import {createClient,type SupabaseClient} from '@supabase/supabase-js';
const url=import.meta.env.VITE_SUPABASE_URL as string|undefined;
const anonKey=import.meta.env.VITE_SUPABASE_ANON_KEY as string|undefined;
export const isSupabaseConfigured=Boolean(url&&anonKey);
export const dataMode:'supabase'|'demo'=isSupabaseConfigured?'supabase':'demo';
/** Client-side anon credentials only. Never expose a service role key. */
export const supabase:SupabaseClient|null=isSupabaseConfigured?createClient(url!,anonKey!,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},global:{headers:{'X-Client-Info':'auto-margem-web'}}}):null;
export function requireSupabase():SupabaseClient{if(!supabase)throw new Error('Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.');return supabase;}
