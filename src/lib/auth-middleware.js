import { createMiddleware } from "@tanstack/react-start";
import { getRequest, setResponseStatus } from "@tanstack/react-start/server";
import { supabase } from "@/lib/supabase";
import { createDb } from "@/lib/db.server";

// Both middlewares hand handlers the same lazy `context.getDb()` (service-role database access). It is a
// function, not the client, so a handler that never touches the database answers without needing the key.
const withDb = (next) => {
  let db;
  return next({ context: { getDb: () => (db ??= createDb()) } });
};

// Applied to every server function by src/start.js: sends the visitor's Supabase access token with the call.
export const authMiddleware = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    return next({ headers: token ? { Authorization: `Bearer ${token}` } : {} });
  })
  .server(({ next }) => withDb(next));

// Applied to every request by src/start.js, so a server route handler gets the same `context.getDb()`.
export const requestContextMiddleware = createMiddleware({ type: "request" }).server(({ next }) => withDb(next));

const bearerToken = (request) => /^Bearer (.+)$/i.exec(request.headers.get("authorization") || "")?.[1] ?? null;

const jwtClaims = (token) => {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, "=")));
  } catch {
    return {};
  }
};

// The signed-in user for this request, or null. Only an auth rejection means "not signed in";
// outages propagate as themselves.
async function currentUser(context, request) {
  const token = bearerToken(request);
  if (!token) return null;
  const db = context.getDb();
  const { data, error } = await db.supabase.auth.getUser(token);
  if (error) {
    if ([400, 401, 403].includes(error.status)) return null;
    throw error;
  }
  const user = data?.user;
  if (!user) return null;
  // A user with an authenticator app must have completed the code step (aal2).
  const hasFactor = (user.factors ?? []).some((f) => f.status === "verified");
  if (hasFactor && jwtClaims(token).aal !== "aal2") return null;

  const { data: profile } = await db.supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return {
    id: user.id,
    email: user.email,
    full_name: profile?.full_name ?? user.user_metadata?.full_name ?? "",
    role: profile?.role ?? "user",
    created_date: profile?.created_date ?? user.created_at,
  };
}

// Neither middleware above authenticates anyone. Add this to a server function that needs a signed-in
// caller; it rejects anonymous callers and sets `context.user`:
//   createServerFn().middleware([requireUser]).handler(({ context }) => context.user.id)
export const requireUser = createMiddleware({ type: "function" }).server(async ({ next, context }) => {
  const user = await currentUser(context, getRequest());
  if (!user) {
    setResponseStatus(401);
    throw Object.assign(new Error("Unauthorized"), { status: 401, code: "UNAUTHORIZED" });
  }
  return next({ context: { user } });
});

// The same for a server route (only on src/routes/api/* files): answers anonymous callers with 401.
export const requireUserRoute = createMiddleware({ type: "request" }).server(async ({ next, context, request }) => {
  const user = await currentUser(context, request);
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return next({ context: { user } });
});
