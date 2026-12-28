import { createClient, SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are missing. Configure .env.local.");
  if (!client) client = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}

export type Category = {
  id: string; name: string; slug: string; description: string | null;
  image_url: string | null; sort_order: number; is_active: boolean;
};
export type Specimen = {
  id: string; category_id: string; name: string; catalogue_no: string | null;
  description: string | null; identifying_features: string | null;
  educational_value: string | null; image_url: string | null;
  image_path: string | null; is_active: boolean; created_at: string;
};
