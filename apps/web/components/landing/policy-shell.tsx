import Link from "next/link";
import type { ReactNode } from "react";
import { Footer } from "@/components/landing/lovable/Closing";
import { SparlbyHeader } from "@/components/landing/lovable/SparlbyProvablyHero";
import { cn } from "@/lib/utils";

const POLICY_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/cookies", label: "Cookie Policy" },
  { href: "/security", label: "Security" },
] as const;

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
  updatedAt = "November 29, 2026",
  sections,
}: {
  currentPath: string;
  eyebrow: string;
  title: string;
  summary: string;
  updatedAt?: string;
  sections: readonly PolicySection[];
}) {
  return (
    <div className="sparlby-landing min-h-screen bg-[#f8f1e5] text-[#292323]">
      <SparlbyHeader />

      <main className="mx-auto max-w-4xl px-5 pt-12 pb-24 sm:px-8 sm:pt-16">
        <header className="mb-10">
          <p className="inline-flex items-center rounded-full border border-[#edab9e]/60 bg-[#f9e4df] px-3 py-1 font-mono text-[11px] font-semibold tracking-[0.14em] text-[#701024] uppercase">
            {eyebrow}
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-[#292323] sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#5a4f4f]">{summary}</p>
          <p className="mt-3 font-mono text-xs text-[#766a6a]">Last updated: {updatedAt}</p>

          <nav aria-label="Policy pages" className="mt-6 flex flex-wrap gap-2">
            {POLICY_LINKS.map((item) => {
              const active = item.href === currentPath;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "border-[#a51d35] bg-[#f9e4df] text-[#701024]"
                      : "border-[#e5dac8] bg-[#fffcf7] text-[#5a4f4f] hover:border-[#d3c4ae] hover:text-[#292323]",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <article className="rounded-2xl border border-[#e5dac8] bg-[#fffcf7] p-6 shadow-[0_24px_48px_-20px_rgba(41,35,35,0.08)] sm:p-10">
          <div className="grid gap-8">
            {sections.map((section, idx) => (
              <section
                key={section.id}
                aria-labelledby={section.id}
                className={cn(idx > 0 && "border-t border-[#e5dac8] pt-8")}
              >
                <h2 id={section.id} className="font-display text-xl font-semibold text-[#292323]">
                  {section.title}
                </h2>
                <div className="mt-3 grid gap-3 text-sm leading-relaxed text-[#5a4f4f]">{section.body}</div>
              </section>
            ))}
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
