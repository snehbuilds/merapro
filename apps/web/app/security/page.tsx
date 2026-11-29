import type { Metadata } from "next";
import { PolicyShell, type PolicySection } from "@/components/landing/policy-shell";

export const metadata: Metadata = {
  title: "Security",
  description: "How Sparlby protects workspaces with Row-Level Security, encrypted credentials, and signed approvals.",
};

const SECTIONS: readonly PolicySection[] = [
  {
    id: "rls-isolation",
    title: "1. PostgreSQL Row-Level Security (RLS)",
    body: (
      <p>
        Application queries execute under a non-superuser database role with PostgreSQL Row-Level Security enforced on
        every workspace-scoped table. Tenant boundaries are verified at the database layer in addition to API
        authorization checks.
      </p>
    ),
  },
  {
    id: "version-bound-approvals",
    title: "2. Version-Bound Approvals & Zero-LLM Publisher",
    body: (
      <p>
        Publishing is deterministic: the Publisher agent contains no LLM and will only call an official platform adapter
        with a cryptographic approval token bound to the exact post version and target account. Any edit invalidates the
        prior token until a human approves again.
      </p>
    ),
  },
  {
    id: "credential-protection",
    title: "3. Credential Encryption & Scoped Access",
    body: (
      <p>
        Social platform OAuth tokens are encrypted at rest with a dedicated master key. Sessions support authenticator
        (TOTP) two-factor authentication, recovery codes, PKCE OAuth, and scoped API/MCP tokens with full audit
        logging.
      </p>
    ),
  },
  {
    id: "reporting",
    title: "4. Reporting Security Issues",
    body: (
      <p>
        If you discover a security vulnerability, please report it responsibly to{" "}
        <a href="mailto:support@sparlby.com" className="font-medium text-[#a51d35] underline-offset-4 hover:underline">
          support@sparlby.com
        </a>{" "}
        with reproduction details so we can investigate and remediate promptly.
      </p>
    ),
  },
];

export default function SecurityPage() {
  return (
    <PolicyShell
      currentPath="/security"
      eyebrow="Security"
      title="Security & Data Protection"
      summary="Defense-in-depth across workspace isolation, encrypted platform credentials, and deterministic human-signed publishing."
      sections={SECTIONS}
    />
  );
}
