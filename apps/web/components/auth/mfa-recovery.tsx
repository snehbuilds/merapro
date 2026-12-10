"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { Panel, PanelBody } from "@/components/ui/panel";
import { recoverMfa, requestMfaRecovery, settle } from "@/lib/api/browser";
import { displayMessage } from "@/lib/api/errors";

export function MfaRecovery() {
  const [sent, setSent] = useState(false);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const read = useRef(false);

  useEffect(() => {
    if (read.current) return;
    read.current = true;
    const candidate = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (candidate) window.history.replaceState(window.history.state, "", window.location.pathname);
    setToken(candidate && /^sp_mfa_[A-Za-z0-9_-]{43}$/.test(candidate) ? candidate : null);
  }, []);

  async function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true); setError(null);
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    const result = await settle(requestMfaRecovery({ email }));
    setPending(false);
    if (result.ok) setSent(true); else setError(displayMessage(result.error));
  }

  async function reset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setPending(true); setError(null);
    const result = await settle(recoverMfa({ token }));
    setPending(false);
    if (result.ok) { setDone(true); setToken(null); } else setError(displayMessage(result.error));
  }

  return (
    <Panel aria-labelledby="mfa-recovery-title"><PanelBody className="grid gap-5 p-6 max-narrow:p-4">
      <h1 id="mfa-recovery-title" className="text-lg">Reset two-step verification</h1>
      {error ? <Notice role="alert" tone="danger">{error}</Notice> : null}
      {done ? <Notice role="status" tone="info">Two-step verification was reset. Sign in again, then enroll a new authenticator in Settings → Security.</Notice>
        : token ? <form onSubmit={reset} className="grid gap-4"><p className="text-sm text-fg-muted">This link verifies control of your account email. All existing sessions will be signed out.</p><Button type="submit" variant="primary" disabled={pending}>{pending ? "Resetting…" : "Reset two-step verification"}</Button></form>
        : sent ? <Notice role="status" tone="info">If that email belongs to a verified Sparlby account with two-step verification enabled, a recovery link will arrive shortly. The link expires in 30 minutes.</Notice>
        : <form onSubmit={request} className="grid gap-4"><p className="text-sm text-fg-muted">Enter the verified email used for Sparlby. This works even if you normally sign in with Google and never set a password.</p><Field label="Email"><Input name="email" type="email" autoComplete="username" required /></Field><Button type="submit" variant="primary" disabled={pending}>{pending ? "Sending…" : "Email recovery link"}</Button></form>}
      <Link href="/login" className="text-sm font-semibold underline">Back to sign in</Link>
    </PanelBody></Panel>
  );
}
