import type { Metadata } from "next";
import { PolicyShell, type PolicyHighlight, type PolicySection } from "@/components/landing/policy-shell";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms governing your use of Sparlby, workspaces, human-signed publishing, and connected accounts.",
};

const HIGHLIGHTS: readonly PolicyHighlight[] = [
  {
    label: "Your Content",
    title: "You Own Everything",
    detail: "You retain full ownership of your briefs, drafts, media assets, and published posts across all workspaces.",
  },
  {
    label: "Human Sign-Off",
    title: "Final Say Is Yours",
    detail: "Nothing publishes without a human approval token. You remain responsible for content you approve.",
  },
  {
    label: "Platform Rules",
    title: "Official APIs Only",
    detail: "Connected social accounts must comply with each target platform’s developer and automation policies.",
  },
];

const SECTIONS: readonly PolicySection[] = [
  {
    id: "acceptance",
    title: "1. Acceptance of Terms",
    body: (
      <p>
        By accessing or using Sparlby (<a href="https://www.sparlby.com" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">https://www.sparlby.com</a>), operated by{" "}
        <strong className="text-[#292323]">Sparlby Technologies</strong> (Udyam registration date: 30 November 2026), its web
        console, REST API, TypeScript SDK, or MCP server, you agree to be bound by these Terms of Service. If you use
        Sparlby on behalf of a company, agency, or client, you represent that you have authority to bind that
        organization to these terms. For general inquiries, contact{" "}
        <a href="mailto:hello@sparlby.com" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
          hello@sparlby.com
        </a>.
      </p>
    ),
  },
  {
    id: "accounts-and-security",
    title: "2. Accounts, Workspaces & Credentials",
    body: (
      <>
        <p>
          You must provide accurate registration details and maintain the confidentiality of your password, two-factor
          recovery codes, workspace API keys, and connected platform OAuth tokens.
        </p>
        <p>
          Workspace owners and admins are responsible for managing member roles, invitation links, and approval
          policies within their workspaces. Notify us immediately at{" "}
          <a href="mailto:support@sparlby.com" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
            support@sparlby.com
          </a>{" "}
          if you suspect unauthorized access.
        </p>
      </>
    ),
  },
  {
    id: "human-signed-publishing",
    title: "3. Human-Signed Publishing & Content Responsibility",
    body: (
      <>
        <p>
          Sparlby’s 11-agent pipeline assists with research, drafting, compliance checking, and staggered scheduling,
          and enforces a version-bound human approval step before any post is dispatched.
        </p>
        <p>
          Because AI-generated drafts can contain inaccuracies or require brand judgment, you are solely responsible for
          reviewing, editing, and approving content before publication. You retain all intellectual property rights to
          the content you upload, generate, and publish through Sparlby.
        </p>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "4. Acceptable Use",
    body: (
      <>
        <p>You agree not to use Sparlby to:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Violate the terms of service, API rate limits, or spam/automation rules of LinkedIn, X, Threads, Meta,
            Bluesky, Reddit, YouTube, WordPress, Telegram, WhatsApp, or any other connected service.
          </li>
          <li>Publish unlawful, defamatory, deceptive, or infringing content, or distribute malware.</li>
          <li>
            Attempt to bypass PostgreSQL Row-Level Security, authentication gates, rate limits, or approval token
            verification.
          </li>
          <li>Scrape, reverse-engineer, or overload Sparlby infrastructure outside documented APIs.</li>
        </ul>
      </>
    ),
  },
  {
    id: "plans-and-billing",
    title: "5. Plans, Quotas & Billing",
    body: (
      <>
        <p>
          Sparlby offers Starter, Pro, and Agency plans with usage allowances detailed on the Pricing page. Exceeding
          monthly post or connected-account limits may pause new publishing until the next cycle or plan upgrade.
        </p>
        <p>
          Paid subscriptions renew according to your chosen monthly or annual billing cadence and may be upgraded,
          downgraded, or canceled from Workspace Settings before the next renewal date.
        </p>
      </>
    ),
  },
  {
    id: "availability-and-liability",
    title: "6. Availability, Disclaimers & Limitation of Liability",
    body: (
      <>
        <p>
          We work to keep Sparlby reliable, but third-party social APIs, RSS feeds, and LLM providers may experience
          outages or policy changes beyond our control. Sparlby is provided “as is” and “as available” without
          warranties of any kind, express or implied.
        </p>
        <p>
          To the maximum extent permitted by law, Sparlby will not be liable for any indirect, incidental, special, or
          consequential damages, or loss of profits, data, or audience reach arising from your use of the service.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <PolicyShell
      currentPath="/terms"
      eyebrow="Terms"
      title="Terms of Service"
      summary="The rules, ownership rights, and publishing responsibilities that govern your use of Sparlby."
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
    />
  );
}
