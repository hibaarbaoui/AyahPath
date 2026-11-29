import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Lock, Mail } from "lucide-react";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaManage } from "@/components/auth/MfaManage";
import { MfaHeader, MfaNotice, MfaScreen } from "@/components/auth/MfaParts";
import { signInToManageMfa } from "@/lib/authMfaFlow";
import { safeReturnTo } from "@/lib/authReturnTo";

// The /mfa page manages authenticator-app security settings using email/password sign-in.
export function MfaPage() {
  const [managing, setManaging] = useState(null);
  return (
    <MfaScreen>
      {managing ? <MfaManage session={managing} returnTo={safeReturnTo()} /> : <ConfirmIdentity onManage={setManaging} />}
    </MfaScreen>
  );
}

function ConfirmIdentity({ onManage }) {
  const [challenge, setChallenge] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      setChallenge(await signInToManageMfa(email, password));
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  if (challenge) return <MfaFlow challenge={challenge} returnTo={safeReturnTo()} onManage={onManage} />;

  return (
    <>
      <MfaHeader title="Manage two-factor authentication" description="Sign in with your email and password to continue" />
      <MfaNotice error={error} />
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="mfa-email">Email</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="mfa-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="mfa-password">Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="mfa-password" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(event) => setPassword(event.target.value)} className="h-12 pl-10" required />
          </div>
        </div>
        <Button type="submit" className="h-12 w-full font-medium" disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Continue
        </Button>
      </form>
    </>
  );
}
