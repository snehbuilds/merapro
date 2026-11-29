"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check } from "./icons";
import { Button } from "@/components/ui/button";
import { Reveal, SectionHeading } from "./Reveal";
import { cn } from "@/lib/utils";

export interface PricingTier {
  name: string;
  tagline: string;
  monthly: number;
  annual: number;
  featured?: boolean;
  cta: string;
  href: string;
  limitBadge: string;
  features: readonly string[];
}

export const PRICING_TIERS: readonly PricingTier[] = [
  {
    name: "Starter",
    tagline: "For solo creators testing multi-platform publishing with human sign-off.",
    monthly: 0,
    annual: 0,
    cta: "Start free",
    href: "/register",
    limitBadge: "Up to 30 posts / month",
    features: [
      "Up to 30 posts / month",
      "Up to 3 connected social accounts",
      "1 workspace & brand voice profile",
      "Full 11-agent research-to-draft pipeline",
      "One-tap approvals via Telegram & WhatsApp",
      "Cryptographically signed approval tokens",
    ],
  },
  {
    name: "Pro",
    tagline: "For creators and lean teams saving hours every week across every channel.",
    monthly: 29,
    annual: 24,
    featured: true,
    cta: "Start 14-day free trial",
    href: "/register",
    limitBadge: "Unlimited posts / month",
    features: [
      "Unlimited posts & post sets",
      "Up to 15 connected social accounts",
      "3 workspaces & unlimited RSS/Atom feeds",
      "Adaptive stagger scheduling across groups",
      "Per-account voice rules & compliance checks",
      "Performance analytics & engagement inbox",
    ],
  },
  {
    name: "Agency",
    tagline: "For multi-brand agencies, editorial desks, and custom API integrations.",
    monthly: 99,
    annual: 79,
    cta: "Get started",
    href: "/register",
    limitBadge: "Unlimited workspaces & posts",
    features: [
      "Unlimited posts, workspaces & client brands",
      "Unlimited connected accounts & team seats",
      "Role-based approvals & full audit log",
      "26-tool MCP server for Claude & Cursor",
      "Full REST API & @sparlby/sdk access",
      "Dedicated self-hosted & webhook support",
    ],
  },
];

type CellValue = string | boolean;

interface ComparisonRow {
  label: string;
  starter: CellValue;
  pro: CellValue;
  agency: CellValue;
}

interface ComparisonGroup {
  group: string;
  rows: readonly ComparisonRow[];
}

const COMPARISON_GROUPS: readonly ComparisonGroup[] = [
  {
    group: "Usage & Limits",
    rows: [
      { label: "Published posts per month", starter: "Up to 30", pro: "Unlimited", agency: "Unlimited" },
      { label: "Connected social accounts", starter: "Up to 3", pro: "Up to 15", agency: "Unlimited" },
      { label: "Workspaces", starter: "1", pro: "3", agency: "Unlimited" },
      { label: "Team seats", starter: "1", pro: "Up to 5", agency: "Unlimited" },
      { label: "RSS / Atom industry feeds", starter: "Up to 3", pro: "Unlimited", agency: "Unlimited" },
    ],
  },
  {
    group: "11-Agent Pipeline & Content",
    rows: [
      { label: "Research, Writer, Hashtag & Media agents", starter: true, pro: true, agency: true },
      { label: "Platform-native post sets (10+ platforms)", starter: true, pro: true, agency: true },
      { label: "Per-account voice & tone profiles", starter: "1 profile", pro: "Per account", agency: "Unlimited" },
      { label: "Editor & Compliance policy gate", starter: "Standard", pro: "Custom rules", agency: "Per-brand lock" },
      { label: "Multi-brand campaign grouping", starter: false, pro: true, agency: true },
    ],
  },
  {
    group: "Approvals & Security",
    rows: [
      { label: "Version-bound cryptographic sign-off", starter: true, pro: true, agency: true },
      { label: "Zero-LLM deterministic publisher", starter: true, pro: true, agency: true },
      { label: "Telegram & WhatsApp one-tap approvals", starter: true, pro: true, agency: true },
      { label: "Role-based access & approval policies", starter: false, pro: "Basic", agency: "Full RBAC" },
      { label: "Audit log retention", starter: "7 days", pro: "90 days", agency: "Unlimited" },
    ],
  },
  {
    group: "Scheduling, Analytics & Developer",
    rows: [
      { label: "Adaptive stagger scheduling", starter: "Basic", pro: true, agency: true },
      { label: "Engagement inbox & analytics lift", starter: "Basic", pro: "Full", agency: "Full + export" },
      { label: "REST API & @sparlby/sdk", starter: false, pro: "Read & draft", agency: "Full access" },
      { label: "26-tool MCP server (Claude / Cursor)", starter: false, pro: true, agency: true },
      { label: "Self-hosted Docker & webhook support", starter: "Community", pro: "Email", agency: "Dedicated" },
    ],
  },
];

function ComparisonCell({ value, highlight }: { value: CellValue; highlight?: boolean }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center justify-center rounded-full bg-accent-soft p-1 text-primary" aria-label="Included">
        <Check className="size-3.5" />
      </span>
    );
  }
  if (value === false) {
    return <span className="text-muted-foreground/60" aria-label="Not included">—</span>;
  }
  return <span className={cn("text-sm", highlight ? "font-semibold text-ink" : "text-ink")}>{value}</span>;
}

export function Pricing({ detailed = false }: { detailed?: boolean }) {
  const [annual, setAnnual] = useState(true);

  return (
    <section id="pricing" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          eyebrow="Pricing"
          title={
            <>
              Simple plans. <span className="text-primary">Start free.</span>
            </>
          }
          body="Start free with up to 30 posts per month, full 11-agent drafting, and human-signed publishing. Upgrade only when you grow."
        />
        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex w-fit shrink-0 items-center rounded-full border border-border bg-card p-1"
        >
          <button
            type="button"
            aria-pressed={!annual}
            onClick={() => setAnnual(false)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              !annual ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-ink",
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            aria-pressed={annual}
            onClick={() => setAnnual(true)}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              annual ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-ink",
            )}
          >
            Annual
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 font-mono text-[10px] uppercase",
                annual ? "bg-primary-foreground/20 text-primary-foreground" : "bg-accent-soft text-primary",
              )}
            >
              -20%
            </span>
          </button>
        </div>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        {PRICING_TIERS.map((tier, idx) => {
          const price = annual ? tier.annual : tier.monthly;
          return (
            <Reveal
              key={tier.name}
              delay={idx * 70}
              className={cn(
                "flex flex-col rounded-2xl border p-7 transition-shadow",
                tier.featured
                  ? "border-primary bg-card shadow-lift ring-1 ring-primary/15"
                  : "border-border bg-card shadow-card",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-2xl font-semibold text-ink">{tier.name}</h3>
                {tier.featured ? (
                  <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-primary">
                    Most popular
                  </span>
                ) : (
                  <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {tier.limitBadge}
                  </span>
                )}
              </div>
              <p className="mt-2 min-h-[2.75rem] text-sm leading-relaxed text-muted-foreground">{tier.tagline}</p>

              <div className="mt-6 flex items-baseline gap-1.5 border-b border-border pb-6">
                <span className="font-display text-4xl font-bold tracking-tight text-ink">${price}</span>
                <span className="text-sm text-muted-foreground">/ month</span>
                {annual && price > 0 ? (
                  <span className="ml-auto font-mono text-[11px] text-muted-foreground">Billed annually</span>
                ) : null}
              </div>

              <ul className="mt-6 flex-1 space-y-3 text-sm text-ink">
                {tier.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <Button
                asChild
                size="lg"
                variant={tier.featured ? "primary" : "default"}
                className="group mt-8 w-full justify-center"
              >
                <a href={tier.href}>
                  {tier.cta}
                  <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                </a>
              </Button>
            </Reveal>
          );
        })}
      </div>

      {!detailed ? (
        <div className="mt-8 text-center">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            Compare all plans, limits &amp; features
            <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : null}
    </section>
  );
}

export function PricingComparison() {
  return (
    <section aria-labelledby="comparison-heading" className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
      <div className="mb-10">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-primary">Detailed comparison</p>
        <h2 id="comparison-heading" className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
          Every capability, side by side
        </h2>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th scope="col" className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Feature
              </th>
              <th scope="col" className="px-6 py-4 text-center font-display text-lg font-semibold text-ink">
                Starter <span className="block font-mono text-[11px] font-normal text-muted-foreground">$0 / mo</span>
              </th>
              <th scope="col" className="bg-accent-soft/45 px-6 py-4 text-center font-display text-lg font-semibold text-primary">
                Pro <span className="block font-mono text-[11px] font-normal text-primary/80">from $24 / mo</span>
              </th>
              <th scope="col" className="px-6 py-4 text-center font-display text-lg font-semibold text-ink">
                Agency <span className="block font-mono text-[11px] font-normal text-muted-foreground">from $79 / mo</span>
              </th>
            </tr>
          </thead>
          {COMPARISON_GROUPS.map((section) => (
            <tbody key={section.group}>
              <tr className="border-b border-border bg-muted/25">
                <th
                  colSpan={4}
                  scope="colgroup"
                  className="px-6 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                >
                  {section.group}
                </th>
              </tr>
              {section.rows.map((row) => (
                <tr key={row.label} className="border-b border-border/70 last:border-b-0">
                  <th scope="row" className="px-6 py-3.5 text-sm font-medium text-ink">
                    {row.label}
                  </th>
                  <td className="px-6 py-3.5 text-center">
                    <ComparisonCell value={row.starter} />
                  </td>
                  <td className="bg-accent-soft/25 px-6 py-3.5 text-center">
                    <ComparisonCell value={row.pro} highlight />
                  </td>
                  <td className="px-6 py-3.5 text-center">
                    <ComparisonCell value={row.agency} />
                  </td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  );
}
