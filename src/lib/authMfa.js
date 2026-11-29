import { appClient } from "@/api/ayahpathClient";

// Password sign-in. Resolves to { access_token } when signed in, or { mfa_required: true, next_step, ... }
// when the second step (authenticator app code, or enrolment) is still needed.
export async function loginWithMfa(email, password) {
  return appClient.auth.loginViaEmailPassword(email, password);
}
