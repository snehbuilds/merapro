import type { Metadata } from "next";
import { PolicyShell, type PolicySection } from "@/components/landing/policy-shell";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "How Sparlby uses strictly necessary session cookies and local preferences.",
};

const SECTIONS: readonly PolicySection[] = [
  {
    id: "what-we-use",
    title: "1. Strictly Necessary Session Cookies",
    body: (
      <>
        <p>
          Sparlby uses strictly necessary, first-party cookies to keep you signed in and protect your session against
          cross-site request forgery:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <code className="rounded bg-[#f1e8d9] px-1.5 py-0.5 font-mono text-xs text-[#292323]">__Host-mera_at</code>{" "}
            — short-lived <code className="font-mono text-xs">HttpOnly</code>,{" "}
            <code className="font-mono text-xs">Secure</code>, <code className="font-mono text-xs">SameSite=Lax</code>{" "}
            access token cookie used by our server proxy to authenticate API requests.
          </li>
          <li>
            <code className="rounded bg-[#f1e8d9] px-1.5 py-0.5 font-mono text-xs text-[#292323]">__Host-mera_rt</code>{" "}
            — <code className="font-mono text-xs">HttpOnly</code>, <code className="font-mono text-xs">Secure</code>,{" "}
            <code className="font-mono text-xs">SameSite=Lax</code> refresh token cookie used to renew your session.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "oauth-and-mfa-cookies",
    title: "2. Temporary Authentication Cookies",
    body: (
      <p>
        During Google/Microsoft OAuth sign-in or two-factor authentication, Sparlby sets short-lived{" "}
        <code className="font-mono text-xs">HttpOnly</code> cookies to bind PKCE verifiers and second-step challenges
        to your browser session. These cookies expire automatically after sign-in completes.
      </p>
    ),
  },
  {
    id: "local-storage",
    title: "3. Local Preferences",
    body: (
      <p>
        Inside the workspace app, Sparlby stores interface preferences (such as your chosen theme or palette) in{" "}
        <code className="font-mono text-xs">localStorage</code> so the UI renders without flicker.
      </p>
    ),
  },
  {
    id: "no-ad-cookies",
    title: "4. No Third-Party Advertising Cookies",
    body: (
      <p>
        Sparlby does not use third-party advertising networks, behavioral tracking pixels, or cross-site marketing
        cookies.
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
      sections={SECTIONS}
    />
  );
}
