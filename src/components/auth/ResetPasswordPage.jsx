import { translateUI } from "@/lib/i18n";
import { Trans } from "@/lib/i18n";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { appClient, supabase } from "@/api/ayahpathClient";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
// The /reset-password page; the reset email links here with ?token=.
export function ResetPasswordPage() {
    // The reset e-mail link signs the visitor in with a short-lived recovery session; null while it is being read.
    const [ready, setReady] = useState(null);
    useEffect(() => {
        let active = true;
        supabase.auth.getSession().then(({ data }) => active && setReady(!!data.session));
        const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
            if (active && (event === "PASSWORD_RECOVERY" || session))
                setReady(true);
        });
        return () => { active = false; sub.subscription.unsubscribe(); };
    }, []);
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    async function submit(e) {
        e.preventDefault();
        setError("");
        if (password !== confirm) {
            setError(translateUI("Passwords do not match"));
            return;
        }
        setBusy(true);
        try {
            await appClient.auth.resetPassword({ newPassword: password });
            window.location.href = "/login";
        }
        catch (err) {
            setError(err.message || "Failed to reset password");
            setBusy(false);
        }
    }
    if (ready === null)
        return null;
    if (!ready) {
        return (<AuthLayout icon={AlertTriangle} title={translateUI("Invalid reset link")} subtitle={translateUI("This password reset link is missing or invalid")} footer={<Link to="/forgot-password" className="font-medium text-primary hover:underline"><Trans text="Request a new link"/></Link>}>
        <p className="text-center text-sm text-foreground"><Trans text="The link you used appears to be incomplete. Please request a new password reset email."/></p>
      </AuthLayout>);
    }
    return (<AuthLayout icon={Lock} title={translateUI("New password")} subtitle={translateUI("Enter your new password below")}>
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-password"><Trans text="New password"/></Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true"/>
            <Input id="reset-password" type="password" autoComplete="new-password" autoFocus placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" required/>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="reset-confirm"><Trans text="Confirm password"/></Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true"/>
            <Input id="reset-confirm" type="password" autoComplete="new-password" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-12 pl-10" required/>
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="Resetting..."><Trans text="Reset password"/></SubmitButton>
      </form>
    </AuthLayout>);
}
