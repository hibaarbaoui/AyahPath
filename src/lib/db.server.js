import { createClient } from "@supabase/supabase-js";
import { env } from "cloudflare:workers";
import { entitiesFor } from "@/lib/entities";

// Server-only. Reads configuration from the Worker's environment:
//   SUPABASE_SERVICE_ROLE_KEY  (secret: .dev.vars locally, `wrangler secret put` in production)
//   SUPABASE_URL / SUPABASE_ANON_KEY  (optional here: fall back to the VITE_ values from .env)
const read = (name) => env?.[name] ?? (typeof process !== "undefined" ? process.env?.[name] : undefined);

const supabaseUrl = () => read("SUPABASE_URL") ?? import.meta.env.VITE_SUPABASE_URL;

export function createAdminClient() {
  const key = read("SUPABASE_SERVICE_ROLE_KEY");
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set on the server (see README).");
  return createClient(supabaseUrl(), key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// What server functions receive as `context.getDb()`. Service role: bypasses RLS, so only call it
// after `requireUser` (and `assertAdmin` for admin work).
export function createDb() {
  const supabase = createAdminClient();
  const entities = entitiesFor(supabase, {
    // Deleting a user means deleting the auth account (the profile row follows by cascade).
    User: {
      delete: async (id) => {
        const { error } = await supabase.auth.admin.deleteUser(id);
        if (error) throw Object.assign(new Error(error.message), { status: error.status ?? 400 });
        return { success: true };
      },
    },
  });
  return { supabase, asServiceRole: { entities } };
}
