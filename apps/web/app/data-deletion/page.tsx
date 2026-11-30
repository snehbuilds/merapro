import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell, type PolicyHighlight, type PolicySection } from "@/components/landing/policy-shell";

export const metadata: Metadata = {
  title: "Data Deletion",
  description:
    "How to request deletion of Facebook, Instagram, Threads, and Sparlby account data from Sparlby Technologies, and how automated Meta deletion requests work.",
  alternates: {
    canonical: "https://www.sparlby.com/data-deletion",
  },
  openGraph: {
    title: "Data Deletion · Sparlby",
    description:
      "Instructions for deleting Facebook, Instagram, and Sparlby platform data, plus deletion scope, verification, and status tracking.",
    url: "https://www.sparlby.com/data-deletion",
    type: "website",
  },
};

const HIGHLIGHTS: readonly PolicyHighlight[] = [
  {
    label: "Meta Compliance",
    title: "Automated & Verified",
    detail:
      "Removing Sparlby in Facebook or Instagram triggers our signed_request callback and issues a trackable confirmation code.",
  },
  {
    label: "Direct Requests",
    title: "support@sparlby.com",
    detail:
      "Email our privacy team from your registered address for manual Meta platform data or full Sparlby account deletion.",
  },
  {
    label: "Tenant Isolation",
    title: "Targeted Erasure",
    detail:
      "Meta deletion removes Meta credentials, tokens, and pending Meta jobs while preserving unrelated workspace channels.",
  },
];

const SECTIONS: readonly PolicySection[] = [
  {
    id: "operator",
    title: "1. Operating Business & Contact",
    body: (
      <>
        <p>
          Sparlby (<a href="https://www.sparlby.com" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">https://www.sparlby.com</a>) is operated by{" "}
          <strong className="text-[#292323]">Sparlby Technologies</strong> (Udyam registration date: 30 November 2026).
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-[#292323]">Privacy &amp; Data Deletion Requests:</strong>{" "}
            <a href="mailto:support@sparlby.com" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
              support@sparlby.com
            </a>
          </li>
          <li>
            <strong className="text-[#292323]">General Inquiries:</strong>{" "}
            <a href="mailto:hello@sparlby.com" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
              hello@sparlby.com
            </a>
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "facebook-instagram-deletion",
    title: "2. How to Delete Facebook, Instagram & Threads Platform Data",
    body: (
      <>
        <p>
          You can delete Facebook Page, Instagram, and Threads data stored by Sparlby in two ways:
        </p>
        <ol className="list-decimal space-y-2.5 pl-5">
          <li>
            <strong className="text-[#292323]">Via Facebook / Instagram Settings (Automated):</strong> Go to your
            Facebook, Instagram, or Threads account&apos;s <em>Settings &amp; Privacy → Settings → Apps and Websites</em> (or the equivalent Accounts Center controls), locate{" "}
            <strong className="text-[#292323]">Sparlby</strong>, remove the app, and choose to send a data deletion
            request. Meta sends a cryptographically signed request (<code className="rounded bg-[#f1e8d9] px-1.5 py-0.5 font-mono text-xs text-[#292323]">signed_request</code>) to our callback endpoint, which immediately clears your Meta credentials and returns a confirmation code and status URL.
          </li>
          <li>
            <strong className="text-[#292323]">Via Email Request:</strong> Email{" "}
            <a href="mailto:support@sparlby.com" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
              support@sparlby.com
            </a>{" "}
            with the subject line <code className="rounded bg-[#f1e8d9] px-1.5 py-0.5 font-mono text-xs text-[#292323]">Meta Data Deletion Request</code> from your registered Sparlby account email address, specifying the Facebook Page, Instagram handle, or Threads profile and workspace slug.
          </li>
        </ol>
        <div className="rounded-xl border border-[#e5dac8] bg-[#f4ece0]/65 p-4 text-sm text-[#292323]">
          <strong>Already have a Meta confirmation code?</strong>{" "}
          <Link href="/data-deletion/status" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
            Check your deletion request status →
          </Link>
        </div>
      </>
    ),
  },
  {
    id: "distinction",
    title: "3. Disconnecting an Account vs. Deleting Platform Data vs. Deleting Your Sparlby Account",
    body: (
      <div className="overflow-x-auto rounded-xl border border-[#e5dac8]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#e5dac8] bg-[#f4ece0]/70 font-mono text-[11px] tracking-wider text-[#292323] uppercase">
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">What Happens</th>
              <th className="px-4 py-3">What Is Preserved</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5dac8]">
            <tr>
              <td className="px-4 py-3 font-medium text-[#292323]">Disconnect a Social Account</td>
              <td className="px-4 py-3">
                Revokes the platform grant where supported, clears encrypted OAuth tokens, and marks the channel disconnected in Workspace Settings.
              </td>
              <td className="px-4 py-3">
                Workspace drafts, post history, media assets, analytics snapshots, and other connected channels remain intact.
              </td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-medium text-[#292323]">Delete Meta Platform Data</td>
              <td className="px-4 py-3">
                Clears encrypted Meta OAuth tokens and app-scoped Meta user IDs, anonymizes Meta account profile fields (including linked Facebook, Instagram, or Threads identifiers), and cancels pending Meta publishing jobs.
              </td>
              <td className="px-4 py-3">
                Unrelated workspaces, non-Meta social accounts (e.g., LinkedIn, X, Bluesky), and immutable audit trail records (without credentials) are preserved.
              </td>
            </tr>
            <tr>
              <td className="px-4 py-3 font-medium text-[#292323]">Delete Entire Sparlby Account</td>
              <td className="px-4 py-3">
                Immediately signs you out everywhere and schedules personal account erasure after a 30-day grace period (refused while you are the sole Owner of an active workspace).
              </td>
              <td className="px-4 py-3">
                Audit log entries are retained in pseudonymized form for security and compliance continuity.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: "deletion-scope",
    title: "4. Deletion Scope & Technical Behavior",
    body: (
      <>
        <p>When a Meta data deletion request is processed for an app-scoped Meta user ID:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-[#292323]">Credentials &amp; Tokens:</strong> Envelope-encrypted OAuth access tokens,
            user tokens, and token timestamps are permanently cleared (<code className="rounded bg-[#f1e8d9] px-1.5 py-0.5 font-mono text-xs text-[#292323]">NULL</code>).
          </li>
          <li>
            <strong className="text-[#292323]">Meta Account Identifiers:</strong> The app-scoped Meta user ID, handle,
            display name, avatar URL, and granted scopes on matching Facebook/Instagram connections are cleared or
            replaced with an anonymized placeholder.
          </li>
          <li>
            <strong className="text-[#292323]">Pending Publishing Jobs:</strong> Any queued or retrying scheduled posts
            and scheduled first-comments targeting the affected Meta account are cancelled immediately.
          </li>
          <li>
            <strong className="text-[#292323]">Audit Events:</strong> An append-only audit event recording the deletion
            action, timestamp, confirmation code, and job cancellation count is written without any tokens, secrets, or
            raw Meta user IDs.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "verification-and-retention",
    title: "5. Identity Verification, Processing Time & Retention",
    body: (
      <>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-[#292323]">Identity Verification:</strong> Automated Meta callbacks are verified
            cryptographically using HMAC-SHA256 against our Meta App Secret. Manual requests sent to{" "}
            <a href="mailto:support@sparlby.com" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
              support@sparlby.com
            </a>{" "}
            must originate from the registered account email address (or pass workspace owner verification) before any
            data is modified.
          </li>
          <li>
            <strong className="text-[#292323]">Processing Time:</strong> Automated Meta callback deletions execute
            immediately upon receipt and return a confirmation code and status URL. Verified email requests are
            processed promptly, typically within 7 business days.
          </li>
          <li>
            <strong className="text-[#292323]">Retention &amp; Exceptions:</strong> Full Sparlby account deletion
            includes a 30-day grace period before permanent personal data erasure. De-identified audit logs and
            non-personal deletion status records (confirmation code, status, aggregate counts, and timestamps) are
            retained to prove compliance and preserve security log integrity.
          </li>
        </ul>
      </>
    ),
  },
];

export default function DataDeletionPage() {
  return (
    <PolicyShell
      currentPath="/data-deletion"
      eyebrow="Data Deletion"
      title="Data Deletion Instructions"
      summary="How to delete Facebook, Instagram, and Sparlby account data, and how Sparlby Technologies verifies and processes deletion requests."
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
    />
  );
}
