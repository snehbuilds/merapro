import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/landing/lovable/Closing";
import { SparlbyHeader } from "@/components/landing/lovable/SparlbyProvablyHero";
import { apiBaseUrl } from "@/lib/session/constants";

export const metadata: Metadata = {
  title: "Data Deletion Status",
  description: "Public status tracker for Meta platform data deletion requests processed by Sparlby Technologies.",
  robots: { index: false, follow: false },
};

interface DeletionStatusPayload {
  confirmation_code: string;
  request_type: string;
  status: string;
  accounts_affected: number;
  jobs_cancelled: number;
  requested_at: string;
  completed_at: string | null;
}

async function fetchStatus(code: string): Promise<DeletionStatusPayload | null> {
  if (!code || code.length < 6 || code.length > 128) return null;
  try {
    const res = await fetch(
      `${apiBaseUrl()}/webhooks/meta/data-deletion/status?code=${encodeURIComponent(code)}`,
      { cache: "no-store" },
    );
    if (!res.ok) return null;
    return (await res.json()) as DeletionStatusPayload;
  } catch {
    return null;
  }
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
}

export default async function DataDeletionStatusPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawCode = Array.isArray(params.code) ? params.code[0] : params.code;
  const code = (rawCode ?? "").trim();
  const record = code ? await fetchStatus(code) : null;

  return (
    <div className="sparlby-landing min-h-screen bg-[#f8f1e5] text-[#292323]">
      <SparlbyHeader />

      <main className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
        <p className="inline-flex items-center rounded-full border border-[#edab9e]/60 bg-[#f9e4df] px-3 py-1 font-mono text-[11px] font-semibold tracking-[0.16em] text-[#701024] uppercase">
          Meta Compliance · Status Tracker
        </p>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#292323] sm:text-4xl">
          Data Deletion Request Status
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#5a4f4f]">
          Enter your Meta confirmation code to verify the processing status of a data deletion or deauthorization
          request. No personal information is displayed on this page.
        </p>

        <form
          action="/data-deletion/status"
          method="GET"
          className="mt-7 flex flex-col gap-3 rounded-2xl border border-[#e5dac8] bg-[#fffcf7] p-5 sm:flex-row"
        >
          <label htmlFor="confirmation-code" className="sr-only">
            Confirmation code
          </label>
          <input
            id="confirmation-code"
            name="code"
            type="text"
            defaultValue={code}
            placeholder="Paste your confirmation code"
            required
            minLength={6}
            maxLength={128}
            className="flex-1 rounded-xl border border-[#d3c4ae] bg-[#f8f1e5]/50 px-4 py-2.5 font-mono text-sm text-[#292323] placeholder:text-[#766a6a] focus:border-[#a51d35] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#a51d35] px-5 py-2.5 text-sm font-semibold text-[#fffcf7] transition-colors hover:bg-[#8a172b]"
          >
            Check status
          </button>
        </form>

        {code ? (
          record ? (
            <section
              aria-label="Deletion request details"
              className="mt-8 rounded-2xl border border-[#e5dac8] bg-[#fffcf7] p-6 shadow-[0_24px_48px_-20px_rgba(41,35,35,0.08)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5dac8] pb-4">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.14em] text-[#766a6a] uppercase">Confirmation Code</p>
                  <p className="mt-1 font-mono text-base font-semibold text-[#292323]">{record.confirmation_code}</p>
                </div>
                <span className="inline-flex items-center rounded-full border border-[#b7dfc4] bg-[#ebf7ef] px-3 py-1 font-mono text-xs font-semibold text-[#175933] uppercase">
                  {record.status}
                </span>
              </div>

              <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.12em] text-[#766a6a] uppercase">Request Type</dt>
                  <dd className="mt-1 text-sm font-medium text-[#292323]">
                    {record.request_type === "deauthorize" ? "Meta Deauthorization" : "Meta Data Deletion"}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.12em] text-[#766a6a] uppercase">Platform</dt>
                  <dd className="mt-1 text-sm font-medium text-[#292323]">Meta (Facebook / Instagram)</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.12em] text-[#766a6a] uppercase">Requested At</dt>
                  <dd className="mt-1 font-mono text-xs text-[#292323]">{formatDate(record.requested_at)}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.12em] text-[#766a6a] uppercase">Completed At</dt>
                  <dd className="mt-1 font-mono text-xs text-[#292323]">{formatDate(record.completed_at)}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.12em] text-[#766a6a] uppercase">
                    Connections Cleared
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#292323]">{record.accounts_affected}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.12em] text-[#766a6a] uppercase">
                    Pending Jobs Cancelled
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#292323]">{record.jobs_cancelled}</dd>
                </div>
              </dl>
            </section>
          ) : (
            <div className="mt-8 rounded-2xl border border-[#edab9e] bg-[#f9e4df]/60 p-5 text-sm text-[#701024]">
              No deletion request was found for that confirmation code. Double-check the code from your Meta confirmation
              receipt, or email{" "}
              <a href="mailto:support@sparlby.com" className="font-semibold underline">
                support@sparlby.com
              </a>{" "}
              for assistance.
            </div>
          )
        ) : null}

        <div className="mt-8 text-sm text-[#5a4f4f]">
          <Link href="/data-deletion" className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
            ← Back to Data Deletion Instructions
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
