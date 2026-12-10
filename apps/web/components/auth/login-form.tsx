"use client";

import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { sessionLogin, sessionMfa } from "@/lib/api/browser";
import { formErrors } from "@/lib/api/errors";
import type { LastAuthMethod } from "@/lib/session/cookies";

const FIELDS = ["email", "password"] as const;
type LoginField = (typeof FIELDS)[number];

function GoogleIcon() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

/** `next` is already validated server-side (safeNextPath). */
export function LoginForm({
  next,
  registerHref,
  oauthError,
  mfaPending = false,
  lastUsed,
}: {
  next: string;
  registerHref: string;
  /** Message for a failed Google / Microsoft sign-in (?oauth_error=). */
  oauthError?: string;
  /** ?mfa=1: an OAuth sign-in is waiting for its second step. */
  mfaPending?: boolean;
  lastUsed?: LastAuthMethod;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<"password" | "code">(mfaPending ? "code" : "password");
  const [code, setCode] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<LoginField, string>>>({});
  const [formError, setFormError] = useState<string[]>(oauthError ? [oauthError] : []);
  const oauthQuery = next === "/" ? "" : `?next=${encodeURIComponent(next)}`;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setPending(true);
    setFieldErrors({});
    setFormError([]);
    const result = await sessionLogin({
      email: String(data.get("email") ?? ""),
      password: String(data.get("password") ?? ""),
    });
    if (result.ok) {
      router.replace(next);
      router.refresh();
      return;
    }
    setPending(false);
    if (result.error.code === "mfa_required") {
      setStep("code");
      return;
    }
    if (result.error.code === "invalid_credentials") {
      setFormError([result.error.message || "That email and password don't match."]);
      return;
    }
    const split = formErrors(result.error, FIELDS);
    setFieldErrors(split.fields);
    setFormError(split.form);
  }

  // P2-M2.3: the second step. The challenge is in an httpOnly cookie; only the code is sent.
  async function onCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setFormError([]);
    const result = await sessionMfa({ code: code.trim() });
    if (result.ok) {
      router.replace(next);
      router.refresh();
      return;
    }
    setPending(false);
    setCode("");
    if (result.error.code === "invalid_mfa_challenge") {
      setStep("password");
      setFormError(["That sign-in expired. Sign in again."]);
      return;
    }
    setFormError([result.error.message || "That code is not right."]);
  }

  if (step === "code") {
    return (
      <section
        aria-labelledby="login-title"
        className="overflow-hidden rounded-2xl border border-[#e5dac8] bg-[#fffcf7] shadow-[0_24px_48px_-20px_rgba(41,35,35,0.12)]"
      >
        <div className="grid gap-5 p-7 sm:p-8">
          <div className="grid gap-1.5">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#f9e4df] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.14em] text-[#701024] uppercase">
              <ShieldCheck className="size-3" aria-hidden /> Verification
            </span>
            <h1 id="login-title" className="font-display text-2xl font-bold tracking-tight text-[#292323]">
              Two-step sign-in
            </h1>
            <p className="text-sm text-[#5a4f4f]">
              Enter the 6-digit code from your authenticator app, or one of your recovery codes.
            </p>
          </div>
          <form className="grid gap-4" onSubmit={onCode} noValidate aria-label="Authenticator code">
            {formError.length > 0 ? (
              <Notice tone="danger" role="alert">
                {formError.join(" ")}
              </Notice>
            ) : null}
            <Field label="Code">
              <Input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="h-11 rounded-xl border-[#d3c4ae] bg-[#fffcf7] text-center font-mono text-base tracking-[0.2em]"
              />
            </Field>
            <Button
              type="submit"
              variant="primary"
              disabled={pending || !code.trim()}
              className="h-11 w-full rounded-xl bg-[#a51d35] font-semibold text-[#fffcf7] hover:bg-[#701024]"
            >
              {pending ? "Checking…" : "Continue"}
            </Button>
          </form>
        </div>
        <div className="border-t border-[#e5dac8] bg-[#f4ece0]/60 px-7 py-4 text-center text-xs text-[#5a4f4f] sm:px-8">
          Lost your phone? Use a recovery code.{" "}
          <button
            type="button"
            className="font-semibold text-[#a51d35] underline-offset-4 hover:underline"
            onClick={() => setStep("password")}
          >
            Start over
          </button>
          <span className="mx-1">·</span>
          <a className="font-semibold text-[#a51d35] underline-offset-4 hover:underline" href="/recover-mfa">
            Reset two-step verification by email
          </a>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="login-title"
      className="overflow-hidden rounded-2xl border border-[#e5dac8] bg-[#fffcf7] shadow-[0_24px_48px_-20px_rgba(41,35,35,0.12)]"
    >
      <div className="grid gap-5 p-7 sm:p-8">
        <div className="grid gap-1.5">
          <span className="inline-flex w-fit items-center rounded-full bg-[#f9e4df] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.14em] text-[#701024] uppercase">
            Welcome back
          </span>
          <h1 id="login-title" className="font-display text-2xl font-bold tracking-tight text-[#292323]">
            Sign in to Sparlby
          </h1>
          <p className="text-sm text-[#5a4f4f]">Approve, schedule and review posts across your accounts.</p>
        </div>

        <div className="grid gap-2.5">
          {/* Plain navigations: the start route redirects to the provider. */}
          <Button
            asChild
            variant="outline"
            className="h-11 w-full justify-center gap-2.5 rounded-xl border-[#d3c4ae] bg-[#fffcf7] font-medium text-[#292323] hover:bg-[#f4ece0]"
          >
            <a href={`/api/session/oauth/google/start${oauthQuery}`}>
              <GoogleIcon />
              <span>Continue with Google</span>
              {lastUsed === "google" ? (
                <span className="ml-1 rounded-full bg-[#e5dac8] px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.06em] text-[#5a4f4f] uppercase">
                  Last used
                </span>
              ) : null}
            </a>
          </Button>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.12em] text-[#766a6a] uppercase before:h-px before:flex-1 before:bg-[#e5dac8] before:content-[''] after:h-px after:flex-1 after:bg-[#e5dac8] after:content-['']">
          or
        </div>

        <form className="grid gap-4" onSubmit={onSubmit} noValidate>
          {formError.length > 0 ? (
            <Notice tone="danger" role="alert">
              {formError.join(" ")}
            </Notice>
          ) : null}
          <Field label="Email" error={fieldErrors.email}>
            <Input
              name="email"
              type="email"
              autoComplete="username"
              placeholder="you@company.com"
              required
              autoFocus
              className="h-11 rounded-xl border-[#d3c4ae] bg-[#fffcf7] px-3.5"
            />
          </Field>
          <Field label="Password" error={fieldErrors.password}>
            <div className="relative">
              <Input
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                className="h-11 rounded-xl border-[#d3c4ae] bg-[#fffcf7] pr-10 pl-3.5"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 grid w-10 place-items-center text-[#766a6a] hover:text-[#292323]"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>
          <Link href="/forgot-password" className="justify-self-end text-sm font-semibold text-[#a51d35] underline-offset-4 hover:underline">
            Forgot password?
          </Link>
          <Button
            type="submit"
            variant="primary"
            disabled={pending}
            className="mt-1 h-11 w-full rounded-xl bg-[#a51d35] font-semibold text-[#fffcf7] hover:bg-[#701024]"
          >
            <span>{pending ? "Signing in…" : "Sign in"}</span>
            {!pending && lastUsed === "password" ? (
              <span className="ml-1.5 rounded-full bg-[#fffcf7]/20 px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.06em] text-[#fffcf7] uppercase">
                Last used
              </span>
            ) : null}
          </Button>
        </form>
      </div>
      <div className="border-t border-[#e5dac8] bg-[#f4ece0]/60 px-7 py-4 text-center text-sm text-[#5a4f4f] sm:px-8">
        New to Sparlby?{" "}
        <Link href={registerHref} className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
          Create an account
        </Link>
      </div>
    </section>
  );
}
