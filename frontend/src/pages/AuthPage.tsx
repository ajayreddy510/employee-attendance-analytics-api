import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, ChevronLeft, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../lib/auth";
import { useToast } from "../components/ui/Toast";
import { Button } from "../components/ui/Button";
import { Input, Label } from "../components/ui/Input";
import { Tabs } from "../components/ui/Tabs";
import {
  AppleIcon,
  FacebookIcon,
  GoogleIcon,
  SocialButton,
} from "../components/ui/SocialButtons";
import { cn } from "../lib/cn";

type Mode = "signup" | "signin";
type Channel = "email" | "mobile";

function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const parts = local.split(/[._\-+]+/).filter(Boolean);
  if (parts.length === 0) return "Demo User";
  return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
}

/**
 * Sign up / Sign in screen — a demo auth gate styled after the reference design
 * (dark canvas, yellow accent, Email/Mobile tabs, agreement row, social buttons).
 * Sessions are client-side only; the API is intentionally open.
 */
export default function AuthPage() {
  const { session, signIn } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/";

  const [mode, setMode] = useState<Mode>("signup");
  const [channel, setChannel] = useState<Channel>("email");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) navigate(from, { replace: true });
  }, [session, navigate, from]);

  function toggleMode() {
    setMode((m) => (m === "signup" ? "signin" : "signup"));
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const identity = channel === "email" ? email.trim() : mobile.trim();
    if (!identity) {
      setError(channel === "email" ? "Please enter your email." : "Please enter your mobile number.");
      return;
    }
    if (channel === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(identity)) {
      setError("Enter a valid email address.");
      return;
    }
    if (channel === "mobile" && !/^\+?\d[\d\s-]{7,14}$/.test(identity)) {
      setError("Enter a valid mobile number.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (mode === "signup" && !agreed) {
      setError("Please accept the User Agreement, Privacy Policy and Disclaimer to continue.");
      return;
    }

    setBusy(true);
    await new Promise((resolve) => window.setTimeout(resolve, 450));
    const name = channel === "email" ? nameFromEmail(identity) : "Mobile User";
    signIn({
      name,
      email: channel === "email" ? identity : `${identity.replace(/\D/g, "")}@mobile.demo`,
      method: channel,
    });
    toast({
      tone: "success",
      title: mode === "signup" ? "Account created" : "Welcome back",
      description: `Signed in as ${name} — demo session stored in this browser.`,
    });
    setBusy(false);
  }

  function socialSignIn(provider: string) {
    signIn({
      name: `${provider} Demo`,
      email: `demo@${provider.toLowerCase()}.dev`,
      method: "email",
    });
    toast({
      tone: "info",
      title: `Continue with ${provider}`,
      description: "Decorative in this demo — a local demo session was created.",
    });
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-canvas px-4 py-10">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-brand/[0.07] blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-brand/[0.04] blur-3xl" />

      <div className="relative w-full max-w-[420px] animate-fade-up">
        <div className="rounded-3xl border border-white/[0.06] bg-[#0d0d10] p-6 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)] sm:p-8">
          <button
            type="button"
            onClick={toggleMode}
            aria-label="Switch between sign up and sign in"
            className="mb-6 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-elevated text-zinc-300 transition-colors hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
            {mode === "signup" ? "Create an account" : "Welcome back"}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-500">
            {mode === "signup"
              ? "Track smarter and create a better workplace"
              : "Sign in to your attendance workspace"}
          </p>

          <Tabs
            className="mt-6"
            value={channel}
            onChange={setChannel}
            tabs={[
              { value: "email", label: "Email" },
              { value: "mobile", label: "Mobile Phone" },
            ]}
          />

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            {channel === "email" ? (
              <div>
                <Label htmlFor="auth-email">Email</Label>
                <Input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            ) : (
              <div>
                <Label htmlFor="auth-mobile">Mobile Phone</Label>
                <Input
                  id="auth-mobile"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="Enter your mobile number"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                />
              </div>
            )}

            <div>
              <Label htmlFor="auth-password">Password</Label>
              <div className="relative">
                <Input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  placeholder="Enter your password"
                  className="pr-11"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition-colors hover:text-zinc-200"
                >
                  {showPassword ? (
                    <EyeOff className="h-4.5 w-4.5" />
                  ) : (
                    <Eye className="h-4.5 w-4.5" />
                  )}
                </button>
              </div>
            </div>

            {mode === "signup" ? (
              <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-zinc-400">
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                />
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors",
                    agreed ? "border-brand bg-brand text-black" : "border-zinc-600 bg-elevated",
                  )}
                >
                  {agreed ? <Check className="h-3 w-3" strokeWidth={3.5} /> : null}
                </span>
                <span>
                  I have read and agree to the{" "}
                  <span className="text-zinc-200 underline underline-offset-2">User Agreement</span>,{" "}
                  <span className="text-zinc-200 underline underline-offset-2">Privacy Policy</span>{" "}
                  and{" "}
                  <span className="text-zinc-200 underline underline-offset-2">Disclaimer</span>
                </span>
              </label>
            ) : null}

            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
              >
                {error}
              </p>
            ) : null}

            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? "Please wait…" : mode === "signup" ? "Sign up" : "Sign in"}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-zinc-600">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>

          <div className="space-y-2.5">
            <SocialButton
              icon={<GoogleIcon />}
              label="Continue with Google"
              onClick={() => socialSignIn("Google")}
            />
            <SocialButton
              icon={<FacebookIcon />}
              label="Continue with Facebook"
              onClick={() => socialSignIn("Facebook")}
            />
            <SocialButton
              icon={<AppleIcon />}
              label="Continue with Apple"
              onClick={() => socialSignIn("Apple")}
            />
          </div>

          <p className="mt-6 text-center text-xs text-zinc-500">
            {mode === "signup" ? "Already have an account? " : "New to Pulse? "}
            <button
              type="button"
              onClick={toggleMode}
              className="font-semibold text-brand hover:underline"
            >
              {mode === "signup" ? "Sign in" : "Create an account"}
            </button>
          </p>

          <p className="mt-4 text-center text-[11px] leading-relaxed text-zinc-600">
            Demo experience — this session lives only in your browser. The API is intentionally open
            (no authentication by design).
          </p>
        </div>
      </div>
    </div>
  );
}
