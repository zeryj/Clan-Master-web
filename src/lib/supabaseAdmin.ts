import { createClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

/**
 * Server-only write client. Configure SUPABASE_SERVICE_ROLE_KEY on the server
 * to bypass Supabase RLS for authenticated admin API routes. Never expose this
 * key through a NEXT_PUBLIC_ variable.
 */
export function getSupabaseWriteClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceRoleKey) {
    return createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  // Keep compatibility with existing installations that already allow writes
  // through their anon-key RLS policies.
  return supabase;
}
