"use client";

import {
  BarChart3,
  CalendarClock,
  FileSearch,
  MessageSquareCheck,
  PenLine,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import Provably, { type ProvablyCredential } from "@/components/ui/provably";

const POST_SETS: ProvablyCredential[] = [
  {
    title: "LinkedIn · @sparlby",
    recipient: "Grid Storage Brief",
    accent: "#A51D35",
    icon: "pen",
    skills: ["Operator tone", "Long-form", "120-day window", "3 sources cited"],
  },
  {
    title: "X · @sparlby",
    recipient: "Grid Storage Brief",
    accent: "#701024",
    icon: "type",
    skills: ["Punchy opener", "≤ 280 chars", "Thread hook", "Source linked"],
  },
  {
    title: "Threads · @sparlby",
    recipient: "Grid Storage Brief",
    accent: "#C2590A",
    icon: "chart",
    skills: ["Conversational", "Casual voice", "Solar + storage", "Unique angle"],
  },
];

export function SparlbyProvablyHero() {
  return (
    <Provably
      className="sparlby-provably"
      brand={{ name: "sparlby", href: "#top", logoSrc: "/brand/sparlby-mark.png" }}
      navLinks={[
        {
          label: "Product",
          href: "#product",
          cols: 2,
          items: [
            {
              title: "Research & Discovery",
              desc: "Monitor feeds and build cited briefs",
              href: "#product",
              icon: <FileSearch className="size-4" />,
              tint: "bg-[#F9E4DF] text-[#A51D35]",
            },
            {
              title: "Multi-Account Writer",
              desc: "Distinct platform-native post sets",
              href: "#product",
              icon: <PenLine className="size-4" />,
              tint: "bg-[#FCE8D5] text-[#C2590A]",
            },
            {
              title: "Approval Integrity",
              desc: "Version-bound signed human sign-off",
              href: "#integrity-title",
              icon: <ShieldCheck className="size-4" />,
              tint: "bg-[#E3F0E7] text-[#22704A]",
            },
            {
              title: "Staggered Calendar",
              desc: "Adaptive jitter across account groups",
              href: "#architecture",
              icon: <CalendarClock className="size-4" />,
              tint: "bg-[#E3EAF6] text-[#24549E]",
            },
            {
              title: "11 Typed Agents",
              desc: "Hard boundaries, zero-LLM publisher",
              href: "#architecture",
              icon: <Workflow className="size-4" />,
              tint: "bg-[#F3E8FF] text-[#6B21A8]",
            },
            {
              title: "Mobile Approvals",
              desc: "One-tap review via Telegram & WhatsApp",
              href: "/docs/channels",
              icon: <MessageSquareCheck className="size-4" />,
              tint: "bg-[#F9E4DF] text-[#701024]",
            },
            {
              title: "MCP & AI Tools",
              desc: "26 scoped tools for Claude & Cursor",
              href: "/docs/mcp",
              icon: <Sparkles className="size-4" />,
              tint: "bg-[#FEF3C7] text-[#92400E]",
            },
            {
              title: "Analytics & Lift",
              desc: "Track what worked across every voice",
              href: "/docs/api",
              icon: <BarChart3 className="size-4" />,
              tint: "bg-[#E0F2FE] text-[#0369A1]",
            },
          ],
          footer: { label: "See every capability in Docs", href: "/docs" },
        },
        {
          label: "Solutions",
          href: "#product",
          cols: 1,
          items: [
            {
              title: "Creator Networks",
              desc: "Run multiple brand voices from one brief",
              href: "#product",
              icon: <Sparkles className="size-4" />,
              tint: "bg-[#F9E4DF] text-[#A51D35]",
            },
            {
              title: "Editorial Teams",
              desc: "Enforce compliance before anything ships",
              href: "#integrity-title",
              icon: <ShieldCheck className="size-4" />,
              tint: "bg-[#E3F0E7] text-[#22704A]",
            },
            {
              title: "Developers & Agents",
              desc: "Connect via REST API, SDK, or MCP",
              href: "/docs/sdk",
              icon: <Workflow className="size-4" />,
              tint: "bg-[#E3EAF6] text-[#24549E]",
            },
          ],
          footer: { label: "Read the quickstart guide", href: "/docs/quickstart" },
        },
        {
          label: "Resources",
          href: "/docs",
          cols: 2,
          items: [
            {
              title: "Documentation",
              desc: "Guides, quickstart & architecture",
              href: "/docs",
              icon: <FileSearch className="size-4" />,
              tint: "bg-[#F9E4DF] text-[#A51D35]",
            },
            {
              title: "REST API Reference",
              desc: "Endpoints, auth & error envelopes",
              href: "/docs/api",
              icon: <Workflow className="size-4" />,
              tint: "bg-[#FCE8D5] text-[#C2590A]",
            },
            {
              title: "TypeScript SDK",
              desc: "Typed client for BFF & server apps",
              href: "/docs/sdk",
              icon: <PenLine className="size-4" />,
              tint: "bg-[#E3EAF6] text-[#24549E]",
            },
            {
              title: "llms.txt Index",
              desc: "Machine-readable docs for AI agents",
              href: "/llms.txt",
              icon: <Sparkles className="size-4" />,
              tint: "bg-[#E3F0E7] text-[#22704A]",
            },
          ],
          footer: { label: "Browse full documentation", href: "/docs" },
        },
      ]}
      navCta={{ label: "Get started free", href: "/register" }}
      copy={{
        eyebrow: "Small spark · Big reach",
        lines: ["Create once.", "Fly everywhere."],
        lastWord: "approved.",
        subtext:
          "Sparlby researches the stories in your industry feeds, writes a distinct, platform-native post set for every account you run, and waits for an explicit human sign-off before anything is published.",
      }}
      links={{
        explore: { label: "Get started free", href: "/register" },
        howItWorks: { label: "Explore the system", href: "#product" },
      }}
      toggle={{
        label: "Approve post set",
        hint: { pointer: "Click to approve", touch: "Tap to approve" },
      }}
      stats={{
        value: 125000,
        suffix: "+",
        word: "Posts",
        states: { off: "drafted", on: "approved" },
        note: "Across every Sparlby workspace",
      }}
      certificate={{
        kicker: "Post set",
        type: "Signed Post Variant",
        sampleLabel: "Sample Variant",
        demoNote: "Version-bound approval token preview",
        recipientLabel: "Brief",
        recipientNote: "cited source brief",
        status: { on: "Approved", off: "Awaiting Sign-off" },
        statusDetail: {
          on: "Cryptographically bound to this exact version and account.",
          off: "Switch approval on to stamp this post set.",
        },
        hover: "Inspect variant",
        share: {
          idle: "Copy approval link",
          done: "Link copied",
          locked: "Approve to share",
        },
        tilt: { rest: 9, verified: 4, hover: 0 },
      }}
      credentials={POST_SETS}
      statusBadge={{
        off: "READY TO APPROVE",
        on: "OFFICIALLY APPROVED",
        tail: "HUMAN-SIGNED PUBLISHING",
        stampTilt: -6,
        hint: "Inspect seal",
        back: {
          title: "Version-Bound Sign-off",
          text: "Approvals bind to one post version and one account. Any edit revokes the token.",
          action: "Back",
        },
      }}
    />
  );
}
