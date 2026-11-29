import { supabase } from "@/lib/supabase";

// "required": every user must set up an authenticator app. "optional" (default): users who set one up are
// asked for a code at every sign-in. Set VITE_MFA_POLICY=required in .env to enforce it.
export const MFA_POLICY = import.meta.env.VITE_MFA_POLICY === "required" ? "required" : "optional";

export const httpError = (message, status, extra = {}) => Object.assign(new Error(message), { status, ...extra });

// Verified authenticator-app factors of the signed-in user.
export async function verifiedFactors() {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  return data?.totp ?? [];
}

// What the current session still needs before it counts as signed in: null | "verify" | "enroll".
export async function nextMfaStep() {
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  if (data.nextLevel === "aal2" && data.currentLevel !== "aal2") return "verify";
  if (MFA_POLICY === "required" && (await verifiedFactors()).length === 0) return "enroll";
  return null;
}

// The shape the sign-in screens expect when a second step is needed.
export const mfaChallenge = (step, extra = {}) => ({
  mfa_required: true,
  next_step: step,
  mfa_methods: ["totp"],
  mfa_session_token: "supabase-session",
  ...extra,
});
