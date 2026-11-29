import type { Metadata } from "next";
import { PolicyShell, type PolicySection } from "@/components/landing/policy-shell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Sparlby collects, isolates, encrypts, and protects your account and workspace data.",
};

const SECTIONS: readonly PolicySection[] = [
  {
    id: "information-we-collect",
    title: "1. Information We Collect",
    body: (
      <>
        <p>
          When you create a Sparlby account or workspace, we collect the information you provide directly: your display
          name, email address, authentication credentials (or OAuth identity from Google or Microsoft), workspace
          settings, RSS/Atom feed URLs, and the content briefs, drafts, media assets, and schedules you create.
        </p>
        <p>
          When you connect social publishing accounts (such as LinkedIn, X, Threads, Meta, Bluesky, Reddit, YouTube, or
          WordPress) or approval channels (Telegram, WhatsApp), we store the OAuth tokens and channel identifiers
          required to act on your approved instructions.
        </p>
      </>
    ),
  },
  {
    id: "how-we-use-data",
    title: "2. How We Use Your Data",
    body: (
      <>
        <p>We use your data strictly to operate, secure, and improve the Sparlby service:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Authenticating sessions, enforcing workspace permissions, and verifying multi-factor sign-ins.</li>
          <li>Running Sparlby’s research, writing, editing, and scheduling pipeline for your workspace.</li>
          <li>Delivering approval requests and publishing approved posts to your connected social accounts.</li>
          <li>Maintaining audit logs, rate limits, and operational telemetry to detect abuse or delivery failures.</li>
        </ul>
      </>
    ),
  },
  {
    id: "isolation-and-encryption",
    title: "3. Workspace Isolation & Token Encryption",
    body: (
      <p>
        Every workspace is isolated at the database layer using PostgreSQL Row-Level Security (RLS). Connected social
        account tokens and third-party credentials are encrypted at rest before storage and are never exposed in
        application logs or public responses.
      </p>
    ),
  },
  {
    id: "third-party-processors",
    title: "4. Third-Party Services & AI Providers",
    body: (
      <p>
        Drafting and research requests sent to AI model providers use the provider keys configured for your workspace.
        Approved posts are transmitted only to the official APIs of the social platforms you explicitly authorize. We do
        not sell your personal information or workspace content to third parties.
      </p>
    ),
  },
  {
    id: "retention-and-rights",
    title: "5. Data Retention & Your Rights",
    body: (
      <p>
        You can disconnect social accounts, revoke API keys or MCP clients, and delete workspace content at any time
        from Workspace Settings. For account deletion or data export requests, contact{" "}
        <a href="mailto:support@sparlby.com" className="font-medium text-[#a51d35] underline-offset-4 hover:underline">
          support@sparlby.com
        </a>
        .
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
      sections={SECTIONS}
    />
  );
}
