"use client";

import {
  platformAdminBlock,
  platformAdminLookup,
  platformAdminOverview,
  platformAdminRequestPasswordReset,
  platformAdminUnblock,
  platformAdminUnlock,
  type LookupOut,
  type OverviewOut,
  type UnlockOut,
} from "@sparlby/sdk";
import { useEffect, useState, type FormEvent } from "react";
import { browserApi, settle } from "@/lib/api/browser";
import { displayMessage } from "@/lib/api/errors";

type UserAction = "block" | "unblock" | "request-password-reset";
type ConsoleAction = "unlock" | "overview" | "lookup" | UserAction;
const operations = {
  block: platformAdminBlock,
  unblock: platformAdminUnblock,
  "request-password-reset": platformAdminRequestPasswordReset,
};

const titles = {
  unlock: "Unlock admin view",
  overview: "Load platform totals",
  lookup: "Find user",
  block: "Block user",
  unblock: "Unblock user",
  "request-password-reset": "Send password reset link",
} as const;

const fmt = new Intl.NumberFormat();

type UsageCounts = Pick<
  OverviewOut,
  "workspace_count" | "connected_account_count" | "post_count" | "published_post_count"
>;

function Counts({ counts }: { counts: UsageCounts }) {
  return (
    <>
      <Count title="Workspaces" value={counts.workspace_count} />
      <Count title="Connected accounts" value={counts.connected_account_count} />
      <Count title="Post sets created" value={counts.post_count} />
      <Count title="Published posts" value={counts.published_post_count} />
    </>
  );
}

function Count({ title, value }: { title: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-raised p-4">
      <dt className="text-sm text-fg-muted">{title}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{fmt.format(value)}</dd>
    </div>
  );
}

export function PlatformAdminConsole() {
  const [overview, setOverview] = useState<OverviewOut | null>(null);
  const [account, setAccount] = useState<LookupOut | null>(null);
  const [lookup, setLookup] = useState("");
  const [proof, setProof] = useState("");
  const [reason, setReason] = useState("");
  const [action, setAction] = useState<ConsoleAction>("unlock");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [grant, setGrant] = useState<UnlockOut | null>(null);
  const mutates = action === "block" || action === "unblock" || action === "request-password-reset";
  const requiresProof = action === "unlock" || mutates;

  useEffect(() => {
    if (!grant) return;
    const timer = window.setTimeout(() => {
      setGrant(null);
      setOverview(null);
      setAccount(null);
      setProof("");
      setAction("unlock");
      setMessage("Admin view expired. Unlock it again to continue.");
    }, grant.expires_in * 1_000);
    return () => window.clearTimeout(timer);
  }, [grant]);

  function choose(next: ConsoleAction) {
    setAction(next);
    setProof("");
    setReason("");
    setError("");
    setMessage("");
  }

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || (requiresProof && !/^\d{6}$/.test(proof))) return;
    if (action !== "unlock" && !grant) return;
    if (mutates && !account) return;
    const submittedProof = proof;
    setProof("");
    setError("");
    setMessage("");
    setPending(true);
    try {
      if (action === "unlock") {
        const result = await settle(
          platformAdminUnlock({
            client: browserApi,
            body: { proof: submittedProof },
            cache: "no-store",
          }),
        );
        if (!result.ok) return setError(displayMessage(result.error));
        setGrant(result.data);
        setAction("overview");
        setMessage("Admin view unlocked for five minutes.");
      } else if (action === "overview" && grant) {
        const result = await settle(
          platformAdminOverview({
            client: browserApi,
            body: { read_grant: grant.read_grant },
            cache: "no-store",
          }),
        );
        if (!result.ok) return setError(displayMessage(result.error));
        setOverview(result.data);
      } else if (action === "lookup" && grant) {
        setAccount(null);
        const result = await settle(
          platformAdminLookup({
            client: browserApi,
            body: { read_grant: grant.read_grant, lookup: lookup.trim() },
            cache: "no-store",
          }),
        );
        setLookup("");
        if (!result.ok) return setError(displayMessage(result.error));
        setAccount(result.data);
      } else if (mutates && account) {
        const result = await settle(
          operations[action]({
            client: browserApi,
            path: { user_id: account.user_id },
            body: { proof: submittedProof, reason: reason.trim() },
            cache: "no-store",
          }),
        );
        if (!result.ok) return setError(displayMessage(result.error));
        if (action === "block" || action === "unblock") {
          setAccount({ ...account, blocked: action === "block" });
          // The old platform overview no longer describes current status.
          setOverview(null);
        }
        setMessage(
          action === "request-password-reset"
            ? "Reset request accepted. A link is sent only if this account can use password recovery."
            : action === "block"
              ? "User blocked."
              : "User unblocked. They will need to sign in again.",
        );
        setReason("");
        setAction("lookup");
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto grid max-w-5xl gap-6 p-6">
      <header className="grid gap-2">
        <h1 className="text-3xl font-semibold">Platform admin</h1>
        <p className="text-fg-muted">
          Counts and account controls only. No posts, profiles, social handles or workspace details.
        </p>
      </header>

      {overview && (
        <section aria-labelledby="platform-totals">
          <h2 id="platform-totals" className="mb-3 text-xl font-semibold">Platform totals</h2>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Count title="Users" value={overview.user_count} />
            <Count title="Blocked users" value={overview.blocked_user_count} />
            <Count title="Verified users" value={overview.verified_user_count} />
            <Counts counts={overview} />
          </dl>
        </section>
      )}

      {account && (
        <section aria-labelledby="selected-user">
          <h2 id="selected-user" className="mb-2 text-xl font-semibold">User summary</h2>
          <p className="mb-3 text-sm text-fg-muted">
            <code>{account.user_id}</code> · {account.blocked ? "Blocked" : "Active"} ·{" "}
            {account.email_verified ? "Email verified" : "Email not verified"}
          </p>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Counts counts={account} /></dl>
        </section>
      )}

      <form onSubmit={run} className="grid max-w-xl gap-4 rounded-lg border border-border bg-raised p-4" autoComplete="off">
        <label className="grid gap-1">
          Action
          <select
            className="rounded border border-border bg-surface p-2"
            value={action}
            onChange={(event) => choose(event.target.value as ConsoleAction)}
            disabled={pending}
          >
            {!grant && <option value="unlock">{titles.unlock}</option>}
            {grant && <option value="overview">{titles.overview}</option>}
            {grant && <option value="lookup">{titles.lookup}</option>}
            {grant && account && (
              <>
                <option value={account.blocked ? "unblock" : "block"}>
                  {account.blocked ? titles.unblock : titles.block}
                </option>
                {!account.blocked && <option value="request-password-reset">{titles["request-password-reset"]}</option>}
              </>
            )}
          </select>
        </label>
        {action === "lookup" && (
          <label className="grid gap-1">
            Exact email or user ID
            <input className="rounded border border-border bg-surface p-2" value={lookup}
              onChange={(event) => setLookup(event.target.value)} maxLength={254} required disabled={pending} />
          </label>
        )}
        {mutates && account && (
          <label className="grid gap-1">
            Reason for {titles[action].toLowerCase()} on {account.user_id}
            <input className="rounded border border-border bg-surface p-2" value={reason}
              onChange={(event) => setReason(event.target.value)} maxLength={256} required disabled={pending} />
          </label>
        )}
        {requiresProof && (
          <label className="grid gap-1">
          Fresh authenticator code
          <input className="rounded border border-border bg-surface p-2" type="password"
            value={proof} onChange={(event) => setProof(event.target.value)} maxLength={6}
            inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code" required disabled={pending} />
          </label>
        )}
        {mutates && (
          <p className="text-sm text-fg-muted">
            Use a new authenticator code for each account change. No password is shown or set here.
          </p>
        )}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {message && <p role="status" className="text-sm">{message}</p>}
        <button type="submit" disabled={pending} className="w-fit rounded border border-border px-3 py-2 font-semibold disabled:opacity-50">
          {pending ? "Working…" : titles[action]}
        </button>
      </form>
    </main>
  );
}
