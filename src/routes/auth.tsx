import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Mail } from "lucide-react";

import { btnGhost, btnPrimary, card, eyebrow } from "@/components/styles";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — InterviewPilot" },
      { name: "description", content: "Sign in to InterviewPilot with a one-time code sent to your email." },
      { property: "og:title", content: "Sign in — InterviewPilot" },
      { property: "og:description", content: "Sign in to practise mock interviews and keep your feedback." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const googleEnabled = import.meta.env["VITE_ENABLE_GOOGLE"] === "true";
const input =
  "mt-2 w-full rounded-full border border-input bg-background px-5 py-3 text-base focus-visible:outline-2 focus-visible:outline-ring";
const providerButton =
  "inline-flex h-11 w-full items-center justify-center gap-[10px] rounded-full border border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium leading-5 text-[#1F1F1F] transition-opacity hover:opacity-85 disabled:opacity-50";

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-[18px]" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const { ready, session } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  // Already signed in, or just signed in: go to the signed-in home.
  useEffect(() => {
    if (ready && session) void navigate({ to: "/dashboard", replace: true });
  }, [ready, session, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendCode(event?: FormEvent) {
    event?.preventDefault();
    const address = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    const { error: sendError } = await supabase.auth.signInWithOtp({ email: address, options: { shouldCreateUser: true } });
    setBusy(false);
    if (sendError) {
      setError(
        /rate|limit|seconds/i.test(sendError.message)
          ? "Too many requests. Please wait a minute and try again."
          : "We couldn't send the code. Check the email address and try again.",
      );
      return;
    }
    setEmail(address);
    setCode("");
    setStep("code");
    setCooldown(30);
    setNotice(`We sent a code to ${address}. It can take a minute to arrive; check your spam folder too.`);
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    const token = code.replace(/\D/g, "");
    if (token.length < 6) {
      setError("Enter the code from your email.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error: verifyError } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    setBusy(false);
    if (verifyError) {
      setError("That code is wrong or has expired. Check it, or ask for a new one.");
      return;
    }
    // The session arrives through the auth listener in __root.tsx, which moves you on.
  }

  async function google() {
    setBusy(true);
    setError(null);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (oauthError) {
      setError("Google sign-in didn't start. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid max-w-md px-5 py-12 sm:py-20">
      <div className={`${card} p-8`}>
        <p className={`${eyebrow} text-center`}>Welcome</p>
        <h1 className="mt-3 text-center font-display text-4xl leading-tight">Sign in to start practising</h1>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          We email you a one-time code. No password to remember. Your interviews and feedback are saved to your account.
        </p>

        {step === "email" ? (
          <form className="mt-7" onSubmit={sendCode} noValidate>
            <label htmlFor="email" className={eyebrow}>
              Email address
            </label>
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className={input}
            />
            <button type="submit" disabled={busy} className={`${btnPrimary} mt-4 w-full py-3 text-base`}>
              <Mail className="size-4" />
              {busy ? "Sending…" : "Send me a code"}
            </button>
          </form>
        ) : (
          <form className="mt-7" onSubmit={verify}>
            {notice && <p className="rounded-2xl bg-secondary p-3 text-sm">{notice}</p>}
            <label htmlFor="code" className={`${eyebrow} mt-5 block`}>
              One-time code
            </label>
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder="123456"
              className={`${input} text-center text-2xl tracking-[0.4em]`}
            />
            <button type="submit" disabled={busy} className={`${btnPrimary} mt-4 w-full py-3 text-base`}>
              {busy ? "Checking…" : "Verify and sign in"}
            </button>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={busy || cooldown > 0}
                onClick={() => void sendCode()}
                className={btnGhost}
              >
                {cooldown > 0 ? `Send a new code in ${cooldown}s` : "Send a new code"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setError(null);
                  setNotice(null);
                }}
                className={btnGhost}
              >
                Use a different email
              </button>
            </div>
          </form>
        )}

        {error && (
          <p role="alert" className="mt-5 text-center text-sm text-destructive">
            {error}
          </p>
        )}

        {googleEnabled && step === "email" && (
          <div className="mt-6">
            <p className="mb-3 text-center text-xs text-muted-foreground">or</p>
            <button type="button" disabled={busy} onClick={() => void google()} className={providerButton}>
              <GoogleLogo />
              Continue with Google
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
