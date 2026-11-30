import type { Metadata } from "next";
import { PolicyShell, type PolicyHighlight, type PolicySection } from "@/components/landing/policy-shell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Sparlby collects, isolates, encrypts, and protects your account and workspace data.",
};

const HIGHLIGHTS: readonly PolicyHighlight[] = [
  {
    label: "Tenant Isolation",
    title: "Row-Level Security",
    detail: "Every workspace is isolated in PostgreSQL under a non-superuser role with RLS enforced on every query.",
  },
  {
    label: "Credentials",
    title: "Encrypted at Rest",
    detail: "Social platform OAuth tokens are wrapped with a dedicated master key and never logged or exposed.",
  },
  {
    label: "Zero Ad Tracking",
    title: "No Data Sales",
    detail: "We never sell your workspace content, connected audience data, or personal details to third parties.",
  },
];

const SECTIONS: readonly PolicySection[] = [
  {
    id: "information-we-collect",
    title: "1. Information We Collect",
    body: (
      <>
        <p>
          Sparlby (<a href="https://www.sparlby.com" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">https://www.sparlby.com</a>) is operated by{" "}
          <strong className="text-[#292323]">Sparlby Technologies</strong> (Udyam registration date: 30 November 2026).
          Sparlby collects only the information needed to authenticate you, run your multi-agent content pipeline, and
          publish posts you explicitly approve:
        </p>
        <div className="overflow-x-auto rounded-xl border border-[#e5dac8]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#e5dac8] bg-[#f4ece0]/70 font-mono text-[11px] tracking-wider text-[#292323] uppercase">
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Examples</th>
                <th className="px-4 py-3">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5dac8]">
              <tr>
                <td className="px-4 py-3 font-medium text-[#292323]">Account &amp; Profile</td>
                <td className="px-4 py-3">Display name, email address, hashed password, OAuth subject (Google / Microsoft)</td>
                <td className="px-4 py-3">Sign-in, invitations, email verification, and MFA</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[#292323]">Workspace Content</td>
                <td className="px-4 py-3">RSS/Atom feeds, research briefs, post variants, media uploads, schedules</td>
                <td className="px-4 py-3">Drafting, compliance review, approval routing, and publishing</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[#292323]">Connected Channels</td>
                <td className="px-4 py-3">Encrypted OAuth tokens for LinkedIn, X, Threads, Meta, Bluesky, Reddit, YouTube, WordPress; Telegram/WhatsApp chat IDs</td>
                <td className="px-4 py-3">One-tap sign-off delivery and publishing approved post sets</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[#292323]">Operational Telemetry</td>
                <td className="px-4 py-3">Request IDs, audit events, IP addresses (when proxied), rate-limit counters</td>
                <td className="px-4 py-3">Abuse prevention, login lockout, and delivery debugging</td>
              </tr>
            </tbody>
          </table>
        </div>
      </>
    ),
  },
  {
    id: "how-we-use-data",
    title: "2. How We Use Your Data",
    body: (
      <>
        <p>We process your information solely to operate, secure, and support the Sparlby platform:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-[#292323]">Authentication &amp; Access Control:</strong> Issuing session cookies,
            verifying TOTP two-factor codes, and enforcing workspace role permissions.
          </li>
          <li>
            <strong className="text-[#292323]">Multi-Agent Pipeline Execution:</strong> Fetching configured feeds,
            generating platform-native post sets, running compliance checks, and queuing approved posts.
          </li>
          <li>
            <strong className="text-[#292323]">Human-Signed Publishing:</strong> Sending approval cards to your
            configured Telegram, WhatsApp, or web inbox and dispatching to official platform APIs only after valid
            cryptographic sign-off.
          </li>
          <li>
            <strong className="text-[#292323]">Reliability &amp; Security:</strong> Maintaining immutable audit logs,
            detecting anomalous sign-ins, and diagnosing failed webhook or API deliveries.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "isolation-and-encryption",
    title: "3. Workspace Isolation & Token Encryption",
    body: (
      <>
        <p>
          Every workspace is isolated at the database layer using PostgreSQL Row-Level Security (RLS). Application
          queries run under a non-superuser role (<code className="rounded bg-[#f1e8d9] px-1.5 py-0.5 font-mono text-xs text-[#292323]">NOBYPASSRLS</code>)
          so tenant boundaries are enforced by the database engine on every read and write.
        </p>
        <p>
          Connected social account OAuth tokens and third-party credentials are encrypted at rest with a dedicated
          master key before storage and are redacted from application logs, traces, and error payloads.
        </p>
      </>
    ),
  },
  {
    id: "third-party-processors",
    title: "4. Third-Party Services & AI Model Providers",
    body: (
      <>
        <p>
          Sparlby interacts with external services only as directed by your workspace configuration:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-[#292323]">AI Model Providers:</strong> Research, Writer, Editor, and Hashtag
            agents call the LLM provider keys you configure in Workspace Settings. Prompts and drafts are sent only to
            those configured providers.
          </li>
          <li>
            <strong className="text-[#292323]">Social Platforms:</strong> Approved posts and media are transmitted to
            the official APIs of the accounts you connect.
          </li>
          <li>
            <strong className="text-[#292323]">Infrastructure &amp; Telemetry:</strong> Hosting, managed database, and
            OpenTelemetry observability services process operational logs and traces with sensitive credentials redacted.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "retention-and-rights",
    title: "5. Data Retention & Your Rights",
    body: (
      <>
        <p>
          We retain account and workspace data for as long as your workspace remains active. You may disconnect social
          accounts, revoke API keys or MCP clients, or remove workspace content at any time from Workspace Settings.
        </p>
        <div className="rounded-xl border border-[#e5dac8] bg-[#f4ece0]/65 p-4 text-sm text-[#292323]">
          <strong>Need an export, Meta platform data deletion, or full account deletion?</strong> Review our{" "}
          <a href="/data-deletion" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
            Data Deletion Instructions
          </a>{" "}
          or email{" "}
          <a href="mailto:support@sparlby.com" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
            support@sparlby.com
          </a>{" "}
          from your registered account address (general inquiries:{" "}
          <a href="mailto:hello@sparlby.com" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
            hello@sparlby.com
          </a>
          ).
        </div>
      </>
    ),
  },
  {
    id: "changes",
    title: "6. Changes to This Policy",
    body: (
      <p>
        We may update this Privacy Policy as Sparlby evolves. Material changes will be reflected by updating the
        “Last updated” date above and, where appropriate, notified within the workspace app or by email.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <PolicyShell
      currentPath="/privacy"
      eyebrow="Privacy"
      title="Privacy Policy"
      summary="How Sparlby collects, isolates, encrypts, and handles your account, workspace, and connected social platform data."
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
    />
  );
}
