// Shared Supabase-backed data and authentication client used by the application.
import { supabase } from "@/lib/supabase";
import { entitiesFor } from "@/lib/entities";
import { MFA_POLICY, httpError, mfaChallenge, nextMfaStep } from "@/lib/assurance";

const entities = entitiesFor(supabase);

const origin = () => (typeof window === "undefined" ? "" : window.location.origin);

async function sessionOrNull() {
  const { data } = await supabase.auth.getSession();
  return data.session ?? null;
}

// After a successful password / OTP step: finished, or a second step is still needed.
async function signInResult() {
  const step = await nextMfaStep();
  if (step) return mfaChallenge(step);
  const session = await sessionOrNull();
  return { access_token: session?.access_token };
}

const auth = {
  async hasToken() {
    return !!(await sessionOrNull());
  },

  // Supabase stores and refreshes the session itself; kept so older call sites keep working.
  setToken() {},

  async me() {
    const session = await sessionOrNull();
    if (!session) throw httpError("Not authenticated", 401);
    // A half-finished sign-in (password done, code not yet entered, or enrolment still required) is not signed in.
    if (await nextMfaStep()) throw httpError("Two-factor authentication required", 401);
    const user = session.user;
    const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    return {
      id: user.id,
      email: user.email,
      full_name: profile?.full_name ?? user.user_metadata?.full_name ?? "",
      role: profile?.role ?? "user",
      created_date: profile?.created_date ?? user.created_at,
    };
  },

  async updateMe(patch) {
    const session = await sessionOrNull();
    if (!session) throw httpError("Not authenticated", 401);
    if (patch.full_name !== undefined) {
      const { error } = await supabase.from("profiles").update({ full_name: patch.full_name }).eq("id", session.user.id);
      if (error) throw httpError(error.message, 400);
      await supabase.auth.updateUser({ data: { full_name: patch.full_name } });
    }
    return auth.me();
  },

  async loginViaEmailPassword(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw httpError(error.message, error.status ?? 400);
    return signInResult();
  },

  // Registration sends a 6-digit code by e-mail (see README: e-mail template). Not signed in until verified.
  async register({ email, password }) {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: origin() } });
    if (error) throw httpError(error.message, error.status ?? 400);
    if (data.user && data.user.identities?.length === 0) {
      throw httpError("An account with this email already exists. Please log in.", 400);
    }
    return { ok: true };
  },

  async verifyOtp({ email, otpCode }) {
    const { error } = await supabase.auth.verifyOtp({ email, token: otpCode, type: "signup" });
    if (error) throw httpError(error.message, error.status ?? 400);
    return signInResult();
  },

  async resendOtp(email) {
    const { error } = await supabase.auth.resend({ type: "signup", email });
    if (error) throw httpError(error.message, error.status ?? 400);
    return { ok: true };
  },

  async resetPasswordRequest(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin()}/reset-password` });
    if (error) throw httpError(error.message, error.status ?? 400);
    return { ok: true };
  },

  // The recovery link signs the visitor in temporarily; this sets the new password and ends that session.
  async resetPassword({ newPassword }) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw httpError(error.message, error.status ?? 400);
    await supabase.auth.signOut();
    return { ok: true };
  },


  async logout(redirectUrl) {
    await supabase.auth.signOut();
    if (redirectUrl && typeof window !== "undefined") window.location.href = redirectUrl;
  },

  redirectToLogin(nextUrl) {
    const next = encodeURIComponent(nextUrl || window.location.href);
    window.location.href = `/login?returnTo=${next}`;
  },
};

export const appClient = { entities, auth, mfaPolicy: MFA_POLICY };
// Re-exported for the few screens that need the raw Supabase client.
export { supabase } from "@/lib/supabase";
