import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { KeyRound, Mail, CheckCircle2, Loader2 } from "lucide-react";

type Step = "email" | "otp" | "reset" | "done";

export const Route = createFileRoute("/admin/forgot")({ component: Forgot });

function Forgot() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [loading, setLoading] = useState(false);

  const sendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!email.includes("@")) { toast.error("Enter a valid email address"); return; }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false },
      });
      if (error) throw error;
      toast.success("Verification code has been sent to your email.");
      setStep("otp");
    } catch (err: any) {
      toast.error(err.message || "Failed to send verification code");
    } finally { setLoading(false); }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) { toast.error("Enter the 6-digit code"); return; }
    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
      if (error) throw error;
      toast.success("Code verified");
      setStep("reset");
    } catch (err: any) {
      toast.error(err.message || "Invalid or expired code");
    } finally { setLoading(false); }
  };

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    if (pw !== pw2) { toast.error("Passwords do not match"); return; }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      toast.success("Password updated successfully");
      setStep("done");
      setTimeout(async () => {
        await supabase.auth.signOut();
        navigate({ to: "/admin/login" });
      }, 1800);
    } catch (err: any) {
      toast.error(err.message || "Failed to update password");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="glass-card rounded-3xl p-8 w-full max-w-md elegant-shadow space-y-6 animate-scale-in">
        <div className="text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 border border-primary/20">
            <KeyRound className="h-6 w-6 text-primary" />
          </div>
          <h1 className="font-display text-3xl mt-4 gold-text">Reset Password</h1>
          <p className="text-xs text-muted-foreground mt-2">
            {step === "email" && "Enter your admin email to receive a verification code."}
            {step === "otp" && `Enter the 6-digit code sent to ${email}`}
            {step === "reset" && "Choose a new password for your account."}
            {step === "done" && "Your password was updated."}
          </p>
        </div>

        {step === "email" && (
          <form onSubmit={sendOtp} className="space-y-4">
            <div>
              <Label>Email address</Label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  required
                  className="pl-10"
                />
              </div>
            </div>
            <Button disabled={loading} className="w-full bg-primary text-primary-foreground gold-glow h-11">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2"/>Sending…</> : "Send verification code"}
            </Button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={verifyOtp} className="space-y-4">
            <div>
              <Label>6-digit code</Label>
              <Input
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g,"").slice(0,6))}
                maxLength={6}
                inputMode="numeric"
                placeholder="000000"
                required
                className="mt-1.5 tracking-[0.5em] text-center font-mono text-2xl h-14"
              />
            </div>
            <Button disabled={loading} className="w-full bg-primary text-primary-foreground gold-glow h-11">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2"/>Verifying…</> : "Verify code"}
            </Button>
            <button type="button" onClick={() => sendOtp()} className="text-xs text-primary/80 hover:text-primary w-full text-center">Resend code</button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={reset} className="space-y-4">
            <div>
              <Label>New password</Label>
              <Input type="password" value={pw} onChange={e => setPw(e.target.value)} required className="mt-1.5 h-11" />
            </div>
            <div>
              <Label>Confirm password</Label>
              <Input type="password" value={pw2} onChange={e => setPw2(e.target.value)} required className="mt-1.5 h-11" />
            </div>
            <Button disabled={loading} className="w-full bg-primary text-primary-foreground gold-glow h-11">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2"/>Saving…</> : "Save password"}
            </Button>
          </form>
        )}

        {step === "done" && (
          <div className="text-center py-6 space-y-3">
            <CheckCircle2 className="h-12 w-12 text-primary mx-auto" />
            <p className="text-sm">Password updated. Redirecting to login…</p>
          </div>
        )}

        <div className="text-center"><Link to="/admin/login" className="text-xs text-muted-foreground hover:text-foreground">← Back to login</Link></div>
      </div>
    </div>
  );
}
