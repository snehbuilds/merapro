import type { Metadata } from "next";
import { FinalCta, Footer } from "@/components/landing/lovable/Closing";
import { Pricing, PricingComparison } from "@/components/landing/lovable/Pricing";
import { SparlbyHeader } from "@/components/landing/lovable/SparlbyProvablyHero";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Compare Sparlby Starter (free up to 30 posts/month), Pro, and Agency plans. Human-signed multi-platform publishing with 11 typed agents.",
};

const FAQS = [
  {
    q: "What counts toward the 30 posts/month limit on Starter?",
    a: "Each published platform variant counts as one post. Drafting, regenerating, and reviewing variants in the Composer or via Telegram/WhatsApp is unlimited.",
  },
  {
    q: "Does Sparlby ever publish without human approval?",
    a: "No. Every plan uses our zero-LLM deterministic Publisher and version-bound approval tokens. Editing a post invalidates prior sign-off until a human approves again.",
  },
  {
    q: "Can I switch plans or cancel anytime?",
    a: "Yes. Upgrade, downgrade, or cancel at any time from Workspace Settings. Annual plans save 20% compared to monthly billing.",
  },
  {
    q: "How is workspace data isolated?",
    a: "Every workspace is isolated at the database level with PostgreSQL Row-Level Security, and connected social account tokens are encrypted at rest.",
  },
] as const;

export default function PricingPage() {
  return (
    <div className="sparlby-landing min-h-screen bg-[#f8f1e5] text-[#292323] [--background:#f8f1e5] [--bg:#f8f1e5] [--border:#e5dac8] [--card:#fffcf7] [--foreground:#292323] [--ink:#292323] [--muted:#f1e8d9] [--muted-foreground:#5a4f4f] [--accent-soft:#f9e4df]">
      <SparlbyHeader />

      <main>
        <Pricing detailed />
        <PricingComparison />

        <section aria-labelledby="pricing-faq-heading" className="mx-auto max-w-4xl px-5 pb-24 sm:px-8">
          <div className="mb-10 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-primary">FAQ</p>
            <h2 id="pricing-faq-heading" className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
              Common questions
            </h2>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2">
            {FAQS.map((item) => (
              <div key={item.q} className="rounded-2xl border border-border bg-card p-6 shadow-card">
                <dt className="font-display text-lg font-semibold text-ink">{item.q}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
