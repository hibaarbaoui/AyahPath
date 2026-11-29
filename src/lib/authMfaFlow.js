import { supabase } from "@/lib/supabase";
import { MFA_POLICY, mfaChallenge, nextMfaStep, verifiedFactors } from "@/lib/assurance";

// Two-factor authentication on Supabase (authenticator-app / TOTP codes). The screens keep the shape they had
// before: a "challenge" describes the step, and mfaSession(challenge) performs it.


export class MfaError extends Error {
  constructor(message, status, retryAfter) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
  // The sign-in is gone (expired session): sign in again.
  get mustSignInAgain() {
    return this.status === 401;
  }
}

const fail = (error) => {
  throw new MfaError(error?.message || "Something went wrong. Try again.", error?.status ?? 400);
};
const ok = ({ data, error }) => (error ? fail(error) : data);

const NO_SMS = "Text-message codes are not available. Use an authenticator app.";
const groups = (secret) => (secret || "").replace(/\s+/g, "").replace(/(.{4})/g, "$1 ").trim();

// One credential-holding session for a second step. `challenge.manage` marks a sign-in meant for editing factors.
export function mfaSession(challenge) {
  const manage = Boolean(challenge?.manage);
  let enrolling = null; // factor being enrolled right now

  const done = async () => {
    const { data } = await supabase.auth.getSession();
    return { access_token: data.session?.access_token, ...(manage ? { mfa_management_token: "supabase-session" } : {}) };
  };

  const firstFactor = async () => {
    const factor = (await verifiedFactors())[0];
    if (!factor) throw new MfaError("No authenticator app is set up for this account.", 400);
    return factor;
  };

  return {
    // Sign in with the enrolled authenticator app.
    verify: async (code) => {
      const factor = await firstFactor();
      ok(await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code }));
      return done();
    },
    sendSignInCode: async () => ({}),

    // Enrolment, and adding or replacing the authenticator during management.
    setupAuthenticator: async () => {
      // A half-finished earlier attempt would block a new one.
      const { data: all } = await supabase.auth.mfa.listFactors();
      for (const f of all?.all ?? []) if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
      const data = ok(
        await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Authenticator ${Date.now()}` })
      );
      enrolling = { id: data.id };
      return { qr_code: data.totp.qr_code, secret: data.totp.secret, secret_formatted: groups(data.totp.secret) };
    },
    confirmAuthenticator: async (code) => {
      if (!enrolling) throw new MfaError("Start the setup again.", 400);
      ok(await supabase.auth.mfa.challengeAndVerify({ factorId: enrolling.id, code }));
      // Replacing: drop the older authenticators now that the new one works.
      for (const f of await verifiedFactors()) {
        if (f.id !== enrolling.id) await supabase.auth.mfa.unenroll({ factorId: f.id }).catch(() => {});
      }
      enrolling = null;
      return done();
    },
    sendPhoneCode: async () => fail({ message: NO_SMS }),
    confirmPhone: async () => fail({ message: NO_SMS }),

    // Management only.
    status: async () => ({ methods: (await verifiedFactors()).length ? ["totp"] : [], phone_hint: null }),
    sendProofCode: async () => fail({ message: NO_SMS }),
    removeMethod: async (method, code) => {
      const factor = await firstFactor();
      ok(await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code }));
      ok(await supabase.auth.mfa.unenroll({ factorId: factor.id }));
      return {};
    },
    forgetDevices: async () => ({}),
  };
}

// Password sign-in that opens factor management instead of signing in to the app.
export async function signInToManageMfa(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) fail(error);
  return manageChallenge();
}

async function manageChallenge() {
  const hasFactor = (await verifiedFactors()).length > 0;
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (hasFactor && data.currentLevel !== "aal2") return mfaChallenge("verify", { manage: true });
  return mfaChallenge("manage", { manage: true });
}


// Email/password is the only supported sign-in method. MFA uses TOTP after password sign-in.
export async function loadSignInOptions() {
  return { name: "AyahPath", auth_config: { mfa_policy: MFA_POLICY, enable_username_password: true } };
}


// After successful TOTP verification, continue to the requested in-app destination.
export function finishSignIn(_accessToken, returnTo) {
  window.location.href = returnTo;
}
