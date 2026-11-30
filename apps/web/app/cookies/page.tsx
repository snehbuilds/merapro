import type { Metadata } from "next";
import { PolicyShell, type PolicyHighlight, type PolicySection } from "@/components/landing/policy-shell";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "How Sparlby uses strictly necessary session cookies and local preferences.",
};

const HIGHLIGHTS: readonly PolicyHighlight[] = [
  {
    label: "First-Party Only",
    title: "Strictly Necessary",
    detail: "Cookies are used exclusively for signed-in sessions, PKCE OAuth flows, and two-factor verification.",
  },
  {
    label: "Security Flags",
    title: "HttpOnly & Secure",
    detail: "Session cookies use __Host- prefixes, HttpOnly, Secure, and SameSite=Lax so scripts cannot read them.",
  },
  {
    label: "No Ad Trackers",
    title: "Zero Behavioral Ads",
    detail: "Sparlby never loads third-party advertising pixels, retargeting tags, or cross-site tracking cookies.",
  },
];

const SECTIONS: readonly PolicySection[] = [
  {
    id: "session-cookies",
    title: "1. Cookies We Set",
    body: (
      <>
        <p>
          Sparlby (operated by <strong className="text-[#292323]">Sparlby Technologies</strong>, Udyam registration date:
          30 November 2026) sets only strictly necessary first-party cookies required to authenticate your browser and
          protect against cross-site request forgery:
        </p>
        <div className="overflow-x-auto rounded-xl border border-[#e5dac8]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#e5dac8] bg-[#f4ece0]/70 font-mono text-[11px] tracking-wider text-[#292323] uppercase">
                <th className="px-4 py-3">Cookie</th>
                <th className="px-4 py-3">Attributes</th>
                <th className="px-4 py-3">Purpose &amp; Lifetime</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5dac8]">
              <tr>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-[#292323]">__Host-sparlby_at</td>
                <td className="px-4 py-3 font-mono text-xs">HttpOnly, Secure, SameSite=Lax</td>
                <td className="px-4 py-3">Short-lived access token (~15 min) used by our BFF proxy to call the API.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-[#292323]">__Host-sparlby_rt</td>
                <td className="px-4 py-3 font-mono text-xs">HttpOnly, Secure, SameSite=Lax</td>
                <td className="px-4 py-3">Refresh token (up to 30 days) used to renew your session seamlessly.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-[#292323]">__Host-sparlby_oauth / __Host-sparlby_mfa</td>
                <td className="px-4 py-3 font-mono text-xs">HttpOnly, Secure, SameSite=Lax / Strict</td>
                <td className="px-4 py-3">Temporary PKCE verifier and MFA challenge cookies cleared after sign-in.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </>
    ),
  },
  {
    id: "local-storage",
    title: "2. Local Browser Storage",
    body: (
      <p>
        Inside the authenticated workspace console, Sparlby stores lightweight interface preferences—such as your
        selected theme (light or dark) and color palette—in <code className="rounded bg-[#f1e8d9] px-1.5 py-0.5 font-mono text-xs text-[#292323]">localStorage</code>{" "}
        so pages render without visual flicker. This data never leaves your browser for advertising purposes.
      </p>
    ),
  },
  {
    id: "no-third-party-cookies",
    title: "3. No Third-Party Marketing Cookies",
    body: (
      <p>
        Sparlby does not embed third-party ad networks, social tracking pixels, or cross-site analytics cookies on our
        landing pages or inside workspaces.
      </p>
    ),
  },
  {
    id: "managing-cookies",
    title: "4. Managing or Clearing Cookies",
    body: (
      <p>
        You can clear session cookies at any time by signing out of Sparlby or using your browser’s cookie settings.
        Because these cookies are strictly necessary for authentication, blocking them will prevent you from signing
        into your workspace.
      </p>
    ),
  },
];

export default function CookiesPage() {
  return (
    <PolicyShell
      currentPath="/cookies"
      eyebrow="Cookies"
      title="Cookie Policy"
      summary="Sparlby uses strictly necessary first-party session cookies and local UI preferences—never third-party ad trackers."
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
    />
  );
}
