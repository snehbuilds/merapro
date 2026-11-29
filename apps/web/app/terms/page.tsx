import type { Metadata } from "next";
import { PolicyShell, type PolicySection } from "@/components/landing/policy-shell";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms governing your use of Sparlby, workspaces, human-signed publishing, and connected accounts.",
};

const SECTIONS: readonly PolicySection[] = [
  {
    id: "acceptance",
    title: "1. Acceptance of Terms",
    body: (
      <p>
        By accessing or using Sparlby (sparlby.com), you agree to be bound by these Terms of Service. If you use
        Sparlby on behalf of an organization or client, you represent that you have authority to bind that entity to
        these terms.
      </p>
    ),
  },
  {
    id: "accounts-and-approvals",
    title: "2. Accounts, Workspaces & Human Sign-Off",
    body: (
      <>
        <p>
          You are responsible for safeguarding your account credentials, two-factor recovery codes, API keys, and
          connected platform authorizations.
        </p>
        <p>
          Sparlby enforces version-bound human approval before publishing. You retain sole responsibility for reviewing
          and approving any content before it is dispatched to your connected social accounts.
        </p>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "3. Acceptable Use",
    body: (
      <>
        <p>You agree not to use Sparlby to:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Violate the terms, rate limits, or automation policies of any connected third-party platform.</li>
          <li>Distribute spam, deceptive impersonation, malware, or unlawful content.</li>
          <li>Probe, bypass, or interfere with workspace isolation, authentication, or rate-limiting controls.</li>
        </ul>
      </>
    ),
  },
  {
    id: "plans-and-availability",
    title: "4. Plans, Billing & Availability",
    body: (
      <p>
        Plan limits (such as Starter, Pro, and Agency allowances) are described on the Pricing page. We may update plan
        features or pricing with advance notice for existing paid subscriptions. We aim for high availability, though
        third-party platform APIs and external feeds remain outside our control.
      </p>
    ),
  },
  {
    id: "liability-and-contact",
    title: "5. Limitation of Liability & Contact",
    body: (
      <p>
        To the maximum extent permitted by law, Sparlby is provided “as is” without warranties of any kind, and Sparlby
        will not be liable for indirect, incidental, or consequential damages. Questions about these terms can be sent to{" "}
        <a href="mailto:support@sparlby.com" className="font-medium text-[#a51d35] underline-offset-4 hover:underline">
          support@sparlby.com
        </a>
        .
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <PolicyShell
      currentPath="/terms"
      eyebrow="Terms"
      title="Terms of Service"
      summary="The rules and responsibilities that govern your use of Sparlby workspaces, approvals, and publishing pipelines."
      sections={SECTIONS}
    />
  );
}
