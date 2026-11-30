import { ArrowUpRight, Mail } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { FinalCta, Footer } from "@/components/landing/lovable/Closing";
import { SparlbyHeader } from "@/components/landing/lovable/SparlbyProvablyHero";
import { cn } from "@/lib/utils";

const POLICY_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/cookies", label: "Cookie Policy" },
  { href: "/security", label: "Security" },
  { href: "/data-deletion", label: "Data Deletion" },
] as const;

export interface PolicyHighlight {
  label: string;
  title: string;
  detail: string;
}

export interface PolicySection {
  id: string;
  title: string;
  body: ReactNode;
}

export function PolicyShell({
  currentPath,
  eyebrow,
  title,
  summary,
  updatedAt = "November 30, 2026",
  effectiveAt = "November 30, 2026",
  appliesTo = "Sparlby Technologies · sparlby.com · API · MCP",
  highlights = [],
  sections,
}: {
  currentPath: string;
  eyebrow: string;
  title: string;
  summary: string;
  updatedAt?: string;
  effectiveAt?: string;
  appliesTo?: string;
  highlights?: readonly PolicyHighlight[];
  sections: readonly PolicySection[];
}) {
  return (
    <div className="sparlby-landing min-h-screen bg-[#f8f1e5] text-[#292323]">
      <SparlbyHeader />

      <main>
        {/* Editorial Hero Band */}
        <section className="relative overflow-hidden border-b border-[#e5dac8] pt-12 pb-12 sm:pt-16 sm:pb-14">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-[#edab9e]/25 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
            <p className="inline-flex items-center rounded-full border border-[#edab9e]/60 bg-[#f9e4df] px-3 py-1 font-mono text-[11px] font-semibold tracking-[0.16em] text-[#701024] uppercase">
              {eyebrow}
            </p>
            <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold tracking-tight text-[#292323] sm:text-5xl">
              {title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#5a4f4f] sm:text-lg">{summary}</p>

            {/* Metadata strip */}
            <dl className="mt-7 grid max-w-4xl gap-4 rounded-2xl border border-[#e5dac8] bg-[#fffcf7]/90 p-4 sm:grid-cols-4 sm:px-6">
              <div>
                <dt className="font-mono text-[10.5px] tracking-[0.12em] text-[#766a6a] uppercase">Operator</dt>
                <dd className="mt-1 text-sm font-semibold text-[#292323]">Sparlby Technologies</dd>
              </div>
              <div>
                <dt className="font-mono text-[10.5px] tracking-[0.12em] text-[#766a6a] uppercase">Last updated</dt>
                <dd className="mt-1 text-sm font-semibold text-[#292323]">{updatedAt}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10.5px] tracking-[0.12em] text-[#766a6a] uppercase">Effective date</dt>
                <dd className="mt-1 text-sm font-semibold text-[#292323]">{effectiveAt}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10.5px] tracking-[0.12em] text-[#766a6a] uppercase">Scope</dt>
                <dd className="mt-1 text-sm font-semibold text-[#292323]">{appliesTo}</dd>
              </div>
            </dl>

            {/* Policy navigation pills */}
            <nav aria-label="Policy pages" className="mt-6 flex flex-wrap gap-2">
              {POLICY_LINKS.map((item) => {
                const active = item.href === currentPath;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors",
                      active
                        ? "border-[#a51d35] bg-[#a51d35] text-[#fffcf7]"
                        : "border-[#e5dac8] bg-[#fffcf7] text-[#5a4f4f] hover:border-[#d3c4ae] hover:text-[#292323]",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </section>

        {/* Body + Sticky TOC */}
        <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
          {highlights.length > 0 ? (
            <div className="mb-10 grid gap-4 md:grid-cols-3">
              {highlights.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#e5dac8] bg-[#fffcf7] p-5 shadow-[0_1px_2px_rgba(41,35,35,0.04),0_8px_24px_-12px_rgba(41,35,35,0.08)]"
                >
                  <p className="font-mono text-[10.5px] font-semibold tracking-[0.14em] text-[#a51d35] uppercase">
                    {item.label}
                  </p>
                  <h2 className="mt-2 font-display text-lg font-semibold text-[#292323]">{item.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#5a4f4f]">{item.detail}</p>
                </div>
              ))}
            </div>
          ) : null}

          <div className="grid gap-10 lg:grid-cols-[240px_1fr] lg:items-start">
            {/* Sticky Table of Contents */}
            <aside className="hidden lg:sticky lg:top-24 lg:block">
              <div className="rounded-2xl border border-[#e5dac8] bg-[#fffcf7] p-4">
                <p className="px-2 font-mono text-[10.5px] font-semibold tracking-[0.14em] text-[#766a6a] uppercase">
                  On this page
                </p>
                <ol className="mt-3 grid gap-1">
                  {sections.map((section, idx) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="flex items-baseline gap-2.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#5a4f4f] transition-colors hover:bg-[#f4ece0] hover:text-[#292323]"
                      >
                        <span className="font-mono text-[10.5px] text-[#a51d35]">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="leading-snug">{section.title.replace(/^\d+\.\s*/, "")}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-4 rounded-2xl border border-[#e5dac8] bg-[#f4ece0]/80 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#292323]">
                  <Mail className="size-3.5 text-[#a51d35]" aria-hidden />
                  Questions or requests?
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5a4f4f]">
                  Reach our team directly for privacy, legal, or security inquiries.
                </p>
                <a
                  href="mailto:support@sparlby.com"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#a51d35] hover:underline"
                >
                  support@sparlby.com <ArrowUpRight className="size-3" aria-hidden />
                </a>
              </div>
            </aside>

            {/* Main Policy Document */}
            <article className="rounded-2xl border border-[#e5dac8] bg-[#fffcf7] p-6 shadow-[0_24px_48px_-20px_rgba(41,35,35,0.08)] sm:p-10">
              <div className="grid gap-9">
                {sections.map((section, idx) => (
                  <section
                    key={section.id}
                    id={section.id}
                    aria-labelledby={`${section.id}-heading`}
                    className={cn("scroll-mt-24", idx > 0 && "border-t border-[#e5dac8] pt-9")}
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-xs font-semibold text-[#a51d35]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <h2
                        id={`${section.id}-heading`}
                        className="font-display text-xl font-semibold tracking-tight text-[#292323] sm:text-2xl"
                      >
                        {section.title.replace(/^\d+\.\s*/, "")}
                      </h2>
                    </div>
                    <div className="mt-3.5 grid gap-3.5 text-[15px] leading-relaxed text-[#5a4f4f]">
                      {section.body}
                    </div>
                  </section>
                ))}
              </div>
            </article>
          </div>
        </div>

        <FinalCta />
      </main>

      <Footer />
    </div>
  );
}
