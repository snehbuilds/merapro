import type { Metadata } from "next";
import { PolicyShell, type PolicyHighlight, type PolicySection } from "@/components/landing/policy-shell";

export const metadata: Metadata = {
  title: "Security",
  description: "How Sparlby protects workspaces with Row-Level Security, encrypted credentials, and signed approvals.",
};

const HIGHLIGHTS: readonly PolicyHighlight[] = [
  {
    label: "Database Layer",
    title: "PostgreSQL RLS",
    detail: "Tenant boundaries are enforced in PostgreSQL on every query via a non-superuser role.",
  },
  {
    label: "Zero-LLM Dispatch",
    title: "Deterministic Publisher",
    detail: "The Publisher agent has no LLM access and verifies a version-bound approval token before shipping.",
  },
  {
    label: "Identity & Access",
    title: "MFA, PKCE & Scopes",
    detail: "Authenticator TOTP, recovery codes, PKCE OAuth, and scoped MCP/API tokens protect every action.",
  },
];

const SECTIONS: readonly PolicySection[] = [
  {
    id: "architecture-controls",
    title: "1. Defense-in-Depth Architecture",
    body: (
      <>
        <p>
          Sparlby (operated by <strong className="text-[#292323]">Sparlby Technologies</strong>, Udyam registration date:
          30 November 2026) is engineered so that agent autonomy never bypasses tenant isolation or human sign-off:
        </p>
        <div className="overflow-x-auto rounded-xl border border-[#e5dac8]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#e5dac8] bg-[#f4ece0]/70 font-mono text-[11px] tracking-wider text-[#292323] uppercase">
                <th className="px-4 py-3">Layer</th>
                <th className="px-4 py-3">Control</th>
                <th className="px-4 py-3">Guarantee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5dac8]">
              <tr>
                <td className="px-4 py-3 font-medium text-[#292323]">Database</td>
                <td className="px-4 py-3">PostgreSQL Row-Level Security (<code className="font-mono text-xs">NOBYPASSRLS</code>)</td>
                <td className="px-4 py-3">One workspace cannot read or mutate another workspace’s rows.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[#292323]">Publishing</td>
                <td className="px-4 py-3">Version-bound cryptographic approval tokens</td>
                <td className="px-4 py-3">Any post edit invalidates prior approval until re-signed by a human.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[#292323]">Credentials</td>
                <td className="px-4 py-3">Master-key encryption at rest</td>
                <td className="px-4 py-3">Platform OAuth tokens are encrypted before DB persistence and redacted in logs.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[#292323]">Transport</td>
                <td className="px-4 py-3">HTTPS/TLS + <code className="font-mono text-xs">__Host-</code> HttpOnly cookies</td>
                <td className="px-4 py-3">Session tokens cannot be accessed by client-side JavaScript.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </>
    ),
  },
  {
    id: "version-bound-approvals",
    title: "2. Version-Bound Approvals & Zero-LLM Publisher",
    body: (
      <p>
        Drafting agents can propose content, but they cannot publish. Only the deterministic Publisher agent holds
        platform dispatch capability, and it requires a valid approval token cryptographically bound to the exact
        content version hash and target account. Editing a post or switching target accounts revokes the token
        automatically.
      </p>
    ),
  },
  {
    id: "authentication-and-mcp",
    title: "3. Authentication, MFA & Scoped MCP Access",
    body: (
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong className="text-[#292323]">Two-Factor Authentication:</strong> Users can enable TOTP authenticator
          apps with one-time recovery codes, and workspaces can enforce 2FA policies for all members.
        </li>
        <li>
          <strong className="text-[#292323]">OAuth &amp; PKCE:</strong> Sign-in with Google and Microsoft as well as
          MCP client authorization use PKCE (<code className="font-mono text-xs">S256</code>) and scoped permissions.
        </li>
        <li>
          <strong className="text-[#292323]">Audit Logging:</strong> Sign-ins, approvals, role changes, API key
          creations, and publish attempts are recorded in the workspace audit log.
        </li>
      </ul>
    ),
  },
  {
    id: "reporting",
    title: "4. Responsible Disclosure",
    body: (
      <div className="rounded-xl border border-[#e5dac8] bg-[#f4ece0]/65 p-4 text-sm text-[#292323]">
        If you discover a security vulnerability, please email{" "}
        <a href="mailto:support@sparlby.com" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
          support@sparlby.com
        </a>{" "}
        with steps to reproduce. Please avoid accessing other users’ data or disrupting production availability while
        testing.
      </div>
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
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
    />
  );
}
