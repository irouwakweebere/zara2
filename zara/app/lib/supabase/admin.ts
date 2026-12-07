import "server-only";

import { createClient } from "@supabase/supabase-js";
import { WebSocket } from "next/dist/compiled/@edge-runtime/primitives/fetch";
import { getSupabaseAdminConfig } from "./config";

export function createSupabaseAdminClient() {
  const config = getSupabaseAdminConfig();
  if (!config) return null;

  return createClient(config.url, config.key, {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: { transport: WebSocket },
  });
}
