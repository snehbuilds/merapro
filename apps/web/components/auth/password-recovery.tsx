"use client";

import { requestPasswordReset, resetPassword } from "@sparlby/sdk";
import Link from "next/link";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { Panel, PanelBody } from "@/components/ui/panel";
import { browserApi, settle } from "@/lib/api/browser";
import { displayMessage } from "@/lib/api/errors";

function RecoveryPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Panel aria-labelledby="password-recovery-title">
      <PanelBody className="grid gap-5 p-6 max-narrow:p-4">
        <h1 id="password-recovery-title" className="text-lg">{title}</h1>
        {children}
        <Link href="/login" className="text-sm font-semibold underline">Back to sign in</Link>
      </PanelBody>
    </Panel>
  );
}

export function ForgotPassword() {
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    setPending(true);
    setError(null);
    const result = await settle(requestPasswordReset({ client: browserApi, body: { email } }));
    setPending(false);
    if (result.ok) {
      setSent(true);
    } else {
      setError(displayMessage(result.error));
    }
  }

  return (
    <RecoveryPanel title="Forgot your password?">
      {sent ? (
        <Notice role="status" tone="info">
          If that address has a password-based Sparlby account, you’ll receive a reset link. If you
          usually sign in with Google, use that sign-in option instead.
        </Notice>
      ) : (
        <form onSubmit={submit} className="grid gap-4">
          <p className="text-sm text-fg-muted">Enter the email you use to sign in to Sparlby.</p>
          {error ? <Notice role="alert" tone="danger">{error}</Notice> : null}
          <Field label="Email"><Input name="email" type="email" autoComplete="username" required /></Field>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Requesting…" : "Request reset link"}
          </Button>
        </form>
      )}
    </RecoveryPanel>
  );
}

export function ResetPassword() {
  const [credential, setCredential] = useState<{ token: string | null } | null>(null);
  const token = credential?.token;
  const ready = credential !== null;
  const readFragment = useRef(false);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    // The fragment never goes to the server. Remove it from history after reading it.
    if (readFragment.current) return;
    readFragment.current = true;
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const candidate = fragment.get("token");
    if (candidate !== null) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    setCredential({ token: candidate && /^sp_pw_[A-Za-z0-9_-]{43}$/.test(candidate) ? candidate : null });
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password !== form.get("confirm")) {
      setError("The passwords don’t match.");
      return;
    }
    setPending(true);
    setError(null);
    const result = await settle(resetPassword({ client: browserApi, body: { token, password } }));
    setPending(false);
    if (result.ok) {
      setCredential({ token: null });
      setDone(true);
    } else {
      setError(displayMessage(result.error));
    }
  }

  return (
    <RecoveryPanel title={done ? "Password changed" : "Choose a new password"}>
      {done ? (
        <Notice role="status" tone="info">Your other sessions were signed out. Sign in with your new password.</Notice>
      ) : ready && token ? (
        <form onSubmit={submit} className="grid gap-4">
          <p className="text-sm text-fg-muted">Choose a password with at least 12 characters.</p>
          {error ? <Notice role="alert" tone="danger">{error}</Notice> : null}
          <Field label="New password">
            <Input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={1024} required />
          </Field>
          <Field label="Confirm new password">
            <Input name="confirm" type="password" autoComplete="new-password" minLength={12} maxLength={1024} required />
          </Field>
          <Button type="submit" variant="primary" disabled={pending}>{pending ? "Saving…" : "Change password"}</Button>
        </form>
      ) : ready ? (
        <Notice tone="danger">
          This link is missing or invalid. <Link href="/forgot-password" className="underline">Request another link</Link>.
        </Notice>
      ) : (
        <p className="text-sm text-fg-muted">Reading your reset link…</p>
      )}
    </RecoveryPanel>
  );
}
