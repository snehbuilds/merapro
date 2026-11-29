"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CalendarClock,
  Check,
  FileSearch,
  MessageSquareCheck,
  Pause,
  PenLine,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { PlatformMark } from "@/components/icons";
import { cn } from "@/lib/utils";
import { Reveal, SectionHeading } from "./Reveal";

type StepId = "discover" | "compose" | "approve" | "publish";

interface StepConfig {
  id: StepId;
  num: string;
  label: string;
  title: string;
  caption: string;
  route: string;
  navId: string;
}

const STEPS: StepConfig[] = [
  {
    id: "discover",
    num: "01",
    label: "Discover",
    title: "Monitor feeds & cite sources",
    caption: "Sparlby scans your industry feeds and compiles a grounded brief before any copy is written.",
    route: "sparlby.com/w/acme/discovery",
    navId: "Discovery",
  },
  {
    id: "compose",
    num: "02",
    label: "Compose",
    title: "Author distinct voices per account",
    caption: "Each account gets its own platform-native variant, length, and tone — never a blind duplicate.",
    route: "sparlby.com/w/acme/composer",
    navId: "Composer",
  },
  {
    id: "approve",
    num: "03",
    label: "Approve",
    title: "One-tap human sign-off",
    caption: "Review exact version-bound previews in the app or via Telegram & WhatsApp before anything ships.",
    route: "sparlby.com/w/acme/approvals",
    navId: "Approvals",
  },
  {
    id: "publish",
    num: "04",
    label: "Distribute",
    title: "Staggered, deterministic publish",
    caption: "Verified tokens unlock official APIs at staggered offsets with adaptive jitter across groups.",
    route: "sparlby.com/w/acme/calendar",
    navId: "Calendar",
  },
];

const RAIL_ITEMS = [
  { label: "Dashboard", icon: Sparkles },
  { label: "Discovery", icon: FileSearch },
  { label: "Composer", icon: PenLine },
  { label: "Approvals", icon: MessageSquareCheck },
  { label: "Calendar", icon: CalendarClock },
];

const STEP_DURATION_MS = 4500;

export function ProductPrototype() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [approvedTap, setApprovedTap] = useState(false);

  const step = STEPS[activeIdx] ?? STEPS[0]!;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setApprovedTap(false);
      setActiveIdx((prev) => (prev + 1) % STEPS.length);
    }, STEP_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    if (step.id !== "approve") return;
    const t = window.setTimeout(() => setApprovedTap(true), 1700);
    return () => window.clearTimeout(t);
  }, [step.id]);

  const isApproved = step.id === "approve" && approvedTap;

  return (
    <section id="product-tour" className="mx-auto max-w-7xl px-5 pt-16 pb-12 sm:px-8 lg:pt-24">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeading
          eyebrow="Inside Sparlby"
          title={
            <>
              See the full loop <span className="text-primary">in motion.</span>
            </>
          }
          body="From feed discovery to multi-account authoring, signed human approval, and staggered publishing — every step lives in one calm workspace."
        />
        <div className="flex items-center gap-2 self-start lg:self-end">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 font-mono text-xs text-ink shadow-card transition-colors hover:border-primary/40 hover:text-primary"
          >
            {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            {playing ? "Pause walkthrough" : "Play walkthrough"}
          </button>
        </div>
      </div>

      {/* Step selector pills */}
      <div className="mt-10 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {STEPS.map((s, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setApprovedTap(false);
                setActiveIdx(idx);
                setPlaying(false);
              }}
              className={cn(
                "relative overflow-hidden rounded-xl border p-3.5 text-left transition-all",
                isActive
                  ? "border-primary bg-card shadow-card"
                  : "border-border bg-card/60 hover:border-primary/30 hover:bg-card",
              )}
            >
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className={cn("font-semibold", isActive ? "text-primary" : "text-muted-foreground")}>
                  {s.num} · {s.label}
                </span>
                {isActive && playing ? (
                  <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                ) : null}
              </div>
              <p className="mt-1.5 text-sm font-semibold text-ink">{s.title}</p>
              {isActive && (
                <motion.div
                  key={`bar-${s.id}-${playing}`}
                  className="absolute bottom-0 left-0 h-0.5 bg-primary"
                  initial={{ width: "0%" }}
                  animate={{ width: playing ? "100%" : "100%" }}
                  transition={{ duration: playing ? STEP_DURATION_MS / 1000 : 0.25, ease: "linear" }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Interactive App Frame */}
      <Reveal delay={80} className="mt-5">
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-lift">
          {/* Browser chrome */}
          <div className="flex items-center gap-3 border-b border-border bg-surface-lovable/70 px-4 py-2.5">
            <div className="flex items-center gap-1.5" aria-hidden>
              <span className="size-2.5 rounded-full bg-[#EDAB9E]" />
              <span className="size-2.5 rounded-full bg-[#E5DAC8]" />
              <span className="size-2.5 rounded-full bg-[#D3C4AE]" />
            </div>
            <div className="mx-auto flex h-7 w-full max-w-sm items-center justify-center rounded-md border border-border bg-card px-3 font-mono text-[11px] text-muted-foreground">
              {step.route}
            </div>
            <span className="hidden rounded bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-medium text-accent-foreground sm:inline-block">
              Live prototype
            </span>
          </div>

          {/* App Shell */}
          <div className="grid min-h-[430px] bg-background md:grid-cols-[200px_1fr]">
            {/* Left Rail */}
            <aside className="hidden flex-col border-r border-border bg-card p-3 md:flex">
              <div className="flex items-center gap-2 px-2 pb-3">
                <Image src="/brand/sparlby-mark.png" alt="" width={24} height={24} className="size-6 object-contain" />
                <span className="font-display text-lg font-bold lowercase tracking-tight text-rail-hi">sparlby</span>
              </div>
              <div className="mb-3 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-ink">
                Acme Energy · Prod
              </div>
              <ul className="space-y-1">
                {RAIL_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = item.label === step.navId;
                  return (
                    <li key={item.label}>
                      <div
                        className={cn(
                          "relative flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors",
                          active
                            ? "bg-accent-soft font-semibold text-accent-foreground before:absolute before:inset-y-1.5 before:-left-3 before:w-[3px] before:rounded-r before:bg-primary"
                            : "text-muted-foreground",
                        )}
                      >
                        <Icon className={cn("size-3.5", active ? "text-primary" : "text-muted-foreground")} />
                        {item.label}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-auto rounded-lg border border-border bg-background p-2.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Safety</p>
                <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-ok">
                  <span className="size-1.5 rounded-full bg-ok" /> Kill switch armed
                </p>
              </div>
            </aside>

            {/* Main Viewport */}
            <div className="flex flex-col p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-primary">
                    Step {step.num} · {step.label}
                  </p>
                  <h3 className="mt-0.5 font-display text-xl text-ink sm:text-2xl">{step.title}</h3>
                </div>
                <p className="max-w-sm text-xs text-muted-foreground">{step.caption}</p>
              </div>

              <div className="relative mt-5 flex-1">
                <AnimatePresence mode="wait">
                  {step.id === "discover" && (
                    <motion.div
                      key="discover"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.25 }}
                      className="grid gap-4 lg:grid-cols-[1.2fr_1fr]"
                    >
                      <div className="rounded-xl border border-border bg-card p-4 shadow-card">
                        <div className="flex items-center justify-between">
                          <span className="rounded bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-accent-foreground">
                            High relevance · 94%
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">Energy Grid Monitor · 6m ago</span>
                        </div>
                        <p className="mt-3 font-display text-lg leading-snug text-ink">
                          Sparlby launches multi-agent social publishing with signed human approvals
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                          Turns one brief into distinct platform-native post sets across 11 typed agents, with Telegram &amp; WhatsApp sign-off and staggered delivery.
                        </p>
                        <div className="mt-4 flex flex-wrap gap-2">
                          {["sparlby.com/docs", "11-Agent Spec", "MCP Server"].map((src) => (
                            <span key={src} className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[10px] text-ink">
                              <Check className="size-3 text-ok" /> {src}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 shadow-card">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-wider text-primary">Research Agent Output</p>
                          <ul className="mt-3 space-y-2 text-xs text-ink">
                            <li className="flex items-start gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-ok" /> 3 primary sources cross-checked</li>
                            <li className="flex items-start gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-ok" /> Target angle: multi-account creators &amp; teams</li>
                            <li className="flex items-start gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-ok" /> Ready for 6 connected accounts</li>
                          </ul>
                        </div>
                        <div className="mt-4 flex items-center justify-between rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground">
                          <span>Hand off to Writer Agent</span>
                          <span>→</span>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {step.id === "compose" && (
                    <motion.div
                      key="compose"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.25 }}
                      className="grid gap-3.5 sm:grid-cols-3"
                    >
                      {[
                        {
                          platform: "linkedin" as const,
                          name: "LinkedIn",
                          tone: "Operator brief",
                          body: "Sparlby is live — 11 typed agents, version-bound Telegram approvals, and deterministic publishing:\n1. Create once\n2. Fly everywhere…",
                          chars: "212 / 3,000",
                        },
                        {
                          platform: "x" as const,
                          name: "X",
                          tone: "Punchy hook",
                          body: "Meet Sparlby: 11 typed agents draft bespoke posts per account, and nothing ships until you tap Approve 👇",
                          chars: "110 / 280",
                        },
                        {
                          platform: "threads" as const,
                          name: "Threads",
                          tone: "Conversational",
                          body: "Cross-posting identical copy never works. Sparlby authors a fresh voice per account — with human sign-off on every post.",
                          chars: "123 / 500",
                        },
                      ].map((v, i) => (
                        <motion.div
                          key={v.name}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.08 }}
                          className="flex flex-col rounded-xl border border-border bg-card p-3.5 shadow-card"
                        >
                          <div className="flex items-center justify-between border-b border-border pb-2.5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                              <PlatformMark platform={v.platform} size="sm" decorative className="text-primary" />
                              {v.name}
                            </span>
                            <span className="rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[9px] font-medium text-accent-foreground">
                              {v.tone}
                            </span>
                          </div>
                          <p className="mt-2.5 flex-1 whitespace-pre-line text-xs leading-relaxed text-ink">{v.body}</p>
                          <p className="mt-3 font-mono text-[10px] text-muted-foreground">{v.chars} chars · v1 draft</p>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}

                  {step.id === "approve" && (
                    <motion.div
                      key="approve"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.25 }}
                      className="grid gap-4 lg:grid-cols-[1.1fr_1fr]"
                    >
                      <div className="rounded-xl border border-border bg-card p-4 shadow-card">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                            <ShieldCheck className="size-4 text-primary" /> Version-bound signature
                          </span>
                          <span className={cn(
                            "rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-colors",
                            isApproved ? "bg-ok-bg text-ok" : "bg-warn-bg text-warn",
                          )}>
                            {isApproved ? "Approved · signed" : "Awaiting sign-off"}
                          </span>
                        </div>
                        <p className="mt-3 rounded-lg border border-border bg-background p-3 text-xs leading-relaxed text-ink">
                          “Meet Sparlby: 11 typed agents draft bespoke posts per account, and nothing ships until you tap Approve.”
                        </p>
                        <p className="mt-3 font-mono text-[10px] text-muted-foreground">
                          hash: sha256:8f4a21c9… · account: @sparlby (X) · v1
                        </p>
                      </div>

                      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
                        <div className="flex items-center gap-2 border-b border-border bg-surface-lovable px-4 py-2.5">
                          <Send className="size-3.5 text-primary" />
                          <span className="text-xs font-semibold text-ink">Sparlby Approval Bot</span>
                          <span className="ml-auto font-mono text-[10px] text-muted-foreground">Telegram</span>
                        </div>
                        <div className="p-4">
                          <p className="text-xs text-ink">
                            3 variants ready for <b>Acme Energy</b>. Tap below to sign and queue.
                          </p>
                          <div className="mt-4 grid grid-cols-2 gap-2">
                            <div className={cn(
                              "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all",
                              isApproved
                                ? "bg-ok text-white scale-[0.98]"
                                : "bg-primary text-primary-foreground",
                            )}>
                              <Check className="size-3.5" />
                              {isApproved ? "Approved!" : "Approve"}
                            </div>
                            <div className="flex items-center justify-center rounded-lg border border-border py-2 text-xs text-muted-foreground">
                              Reject
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {step.id === "publish" && (
                    <motion.div
                      key="publish"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.25 }}
                      className="rounded-xl border border-border bg-card p-4 shadow-card"
                    >
                      <div className="flex items-center justify-between border-b border-border pb-3">
                        <span className="text-xs font-semibold text-ink">Staggered Release Queue</span>
                        <span className="font-mono text-[10px] text-muted-foreground">Adaptive jitter · zero-LLM publisher</span>
                      </div>
                      <div className="mt-3 divide-y divide-border">
                        {[
                          { platform: "linkedin" as const, acct: "@sparlby · LinkedIn", offset: "T + 0m", status: "Published", ok: true },
                          { platform: "x" as const, acct: "@sparlby · X", offset: "T + 16m", status: "Published", ok: true },
                          { platform: "threads" as const, acct: "@sparlby · Threads", offset: "T + 34m", status: "Scheduled", ok: false },
                          { platform: "bluesky" as const, acct: "@sparlby · Bluesky", offset: "T + 52m", status: "Scheduled", ok: false },
                        ].map((row) => (
                          <div key={row.acct} className="flex items-center gap-3 py-2.5 text-xs">
                            <PlatformMark platform={row.platform} size="sm" decorative className="text-primary" />
                            <span className="font-medium text-ink">{row.acct}</span>
                            <span className="ml-auto font-mono text-[11px] text-muted-foreground">{row.offset}</span>
                            <span className={cn(
                              "rounded-full px-2 py-0.5 font-mono text-[10px] font-medium",
                              row.ok ? "bg-ok-bg text-ok" : "bg-accent-soft text-accent-foreground",
                            )}>
                              {row.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
