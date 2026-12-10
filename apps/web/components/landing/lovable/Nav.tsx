"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  ChevronDown,
  FileSearch,
  MessageSquareCheck,
  PenLine,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { Menu, X } from "./icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const navLinks = [
  { href: "/#product", label: "Product" },
  { href: "/#architecture", label: "Architecture" },
  { href: "/pricing", label: "Pricing" },
  { href: "/docs", label: "Docs" },
];

type DropdownKey = "product" | "solutions" | "resources";

interface MenuItem {
  title: string;
  desc: string;
  href: string;
  icon: typeof Sparkles;
  tint: string;
  badge?: string;
}

const PRODUCT_ITEMS: MenuItem[] = [
  {
    title: "AI Content Tag Remover",
    desc: "Free, private image cleanup in your browser",
    href: "/tools/ai-content-tag-remover",
    icon: Sparkles,
    tint: "bg-[#E3F0E7] text-[#22704A]",
    badge: "New",
  },
  {
    title: "Gemini Watermark Remover",
    desc: "Free local tool for Gemini-generated images",
    href: "/tools/gemini-watermark-remover.html",
    icon: Sparkles,
    tint: "bg-[#E3EAF6] text-[#24549E]",
    badge: "New",
  },
  {
    title: "Research & Discovery",
    desc: "Monitor feeds and build cited briefs",
    href: "#product",
    icon: FileSearch,
    tint: "bg-[#F9E4DF] text-[#A51D35]",
  },
  {
    title: "Multi-Account Writer",
    desc: "Distinct platform-native post sets",
    href: "#product",
    icon: PenLine,
    tint: "bg-[#FCE8D5] text-[#C2590A]",
  },
  {
    title: "Approval Integrity",
    desc: "Version-bound signed human sign-off",
    href: "#integrity-title",
    icon: ShieldCheck,
    tint: "bg-[#E3F0E7] text-[#22704A]",
  },
  {
    title: "Staggered Calendar",
    desc: "Adaptive jitter across account groups",
    href: "#architecture",
    icon: CalendarClock,
    tint: "bg-[#E3EAF6] text-[#24549E]",
  },
  {
    title: "11 Typed Agents",
    desc: "Hard boundaries, zero-LLM publisher",
    href: "#architecture",
    icon: Workflow,
    tint: "bg-[#F3E8FF] text-[#6B21A8]",
  },
  {
    title: "Mobile Approvals",
    desc: "One-tap review via Telegram & WhatsApp",
    href: "/docs/channels",
    icon: MessageSquareCheck,
    tint: "bg-[#F9E4DF] text-[#701024]",
  },
  {
    title: "MCP & AI Tools",
    desc: "26 scoped tools for Claude & Cursor",
    href: "/docs/mcp",
    icon: Sparkles,
    tint: "bg-[#FEF3C7] text-[#92400E]",
  },
  {
    title: "Analytics & Lift",
    desc: "Track what worked across every voice",
    href: "/docs/api",
    icon: BarChart3,
    tint: "bg-[#E0F2FE] text-[#0369A1]",
  },
];

const SOLUTIONS_ITEMS: MenuItem[] = [
  {
    title: "Creator Networks",
    desc: "Run multiple brand voices from one brief",
    href: "#product",
    icon: Sparkles,
    tint: "bg-[#F9E4DF] text-[#A51D35]",
  },
  {
    title: "Editorial Teams",
    desc: "Enforce compliance before anything ships",
    href: "#integrity-title",
    icon: ShieldCheck,
    tint: "bg-[#E3F0E7] text-[#22704A]",
  },
  {
    title: "Developers & Agents",
    desc: "Connect via REST API, SDK, or MCP",
    href: "/docs/sdk",
    icon: Workflow,
    tint: "bg-[#E3EAF6] text-[#24549E]",
  },
];

const RESOURCES_ITEMS: MenuItem[] = [
  {
    title: "AI Content Tag Remover",
    desc: "Export a clean image copy in your browser",
    href: "/tools/ai-content-tag-remover",
    icon: Sparkles,
    tint: "bg-[#E3F0E7] text-[#22704A]",
  },
  {
    title: "Gemini Watermark Remover",
    desc: "Clean Gemini-generated images locally",
    href: "/tools/gemini-watermark-remover.html",
    icon: Sparkles,
    tint: "bg-[#E3EAF6] text-[#24549E]",
  },
  {
    title: "Documentation",
    desc: "Guides, quickstart & architecture",
    href: "/docs",
    icon: FileSearch,
    tint: "bg-[#F9E4DF] text-[#A51D35]",
  },
  {
    title: "REST API Reference",
    desc: "Endpoints, auth & error envelopes",
    href: "/docs/api",
    icon: Workflow,
    tint: "bg-[#FCE8D5] text-[#C2590A]",
  },
  {
    title: "TypeScript SDK",
    desc: "Typed client for BFF & server apps",
    href: "/docs/sdk",
    icon: PenLine,
    tint: "bg-[#E3EAF6] text-[#24549E]",
  },
  {
    title: "llms.txt Index",
    desc: "Machine-readable docs for AI agents",
    href: "/llms.txt",
    icon: Sparkles,
    tint: "bg-[#E3F0E7] text-[#22704A]",
  },
];

const MENUS: Record<DropdownKey, { label: string; items: MenuItem[]; cols: 1 | 2; footer?: { label: string; href: string } }> = {
  product: {
    label: "Product",
    items: PRODUCT_ITEMS,
    cols: 2,
    footer: { label: "See every capability in Docs", href: "/docs" },
  },
  solutions: {
    label: "Solutions",
    items: SOLUTIONS_ITEMS,
    cols: 1,
    footer: { label: "Read the quickstart guide", href: "/docs/quickstart" },
  },
  resources: {
    label: "Resources",
    items: RESOURCES_ITEMS,
    cols: 2,
    footer: { label: "Browse full documentation", href: "/docs" },
  },
};

export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      data-slot="wordmark"
      className="inline-flex items-center gap-2.5 rounded-lg px-1 py-0.5 transition-opacity hover:opacity-90"
      aria-label="Sparlby home"
    >
      <Image
        src="/brand/sparlby-mark.png"
        alt=""
        width={40}
        height={40}
        preload
        className="h-9 w-9 scale-115 object-contain"
      />
      <span className="font-display text-2xl font-bold lowercase tracking-tight text-ink">
        sparlby
      </span>
    </Link>
  );
}

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<DropdownKey | null>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const activeConfig = openMenu ? MENUS[openMenu] : null;

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-colors",
        scrolled
          ? "border-border bg-background/90 backdrop-blur-md"
          : "border-transparent bg-background/80 backdrop-blur-sm",
      )}
    >
      <nav
        ref={navRef}
        className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8"
        aria-label="Main"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Wordmark />
          <Link
            href="/tools/ai-content-tag-remover"
            onClick={() => setOpenMenu(null)}
            className="group inline-flex items-center gap-1.5 rounded-full border border-[#d8cefb] bg-[#f4f0ff] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#48379c] transition hover:border-[#a592e5] hover:bg-[#eeebfb]"
            aria-label="New free Sparlby tools"
          >
            <span className="size-1.5 rounded-full bg-[#5540b8]" aria-hidden="true" />
            <span>New · Free tools</span>
          </Link>
        </div>

        {/* Center pill nav */}
        <ul className="hidden items-center gap-1 md:flex">
          {(["product", "solutions", "resources"] as DropdownKey[]).map((key) => {
            const isOpen = openMenu === key;
            return (
              <li key={key} onMouseEnter={() => setOpenMenu(key)}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenMenu(isOpen ? null : key)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                    isOpen
                      ? "bg-accent-soft text-accent-foreground"
                      : "text-muted-foreground hover:bg-surface-lovable hover:text-ink",
                  )}
                >
                  {MENUS[key].label}
                  <ChevronDown className={cn("size-3.5 transition-transform duration-200", isOpen && "rotate-180")} />
                </button>
              </li>
            );
          })}
          <Link
            href="/tools/ai-content-tag-remover"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#d8cefb] bg-[#f4f0ff] px-3.5 py-1.5 text-sm font-semibold text-[#48379c] transition-colors hover:border-[#a592e5] hover:bg-[#eeebfb]"
          >
            Free tools
            <span className="rounded-full bg-[#5540b8] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wide text-white">New</span>
          </Link>
        </ul>

        {/* Right actions */}
        <div className="hidden items-center gap-2 md:flex">
          <Button asChild variant="ghost" size="sm" className="rounded-full">
            <a href="/login">Sign in</a>
          </Button>
          <Button asChild variant="primary" size="sm" className="rounded-full px-4">
            <a href="/register">Get started free</a>
          </Button>
        </div>

        <button
          type="button"
          className="rounded-md p-2 md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-expanded={mobileOpen}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        {/* Desktop dropdown panel */}
        {activeConfig ? (
          <div
            className={cn(
              "absolute left-1/2 top-[calc(100%-4px)] z-50 -translate-x-1/2 pt-2",
              activeConfig.cols === 2 ? "w-[560px]" : "w-[340px]",
            )}
          >
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-lift">
              <div
                className={cn(
                  "grid gap-1.5 p-3",
                  activeConfig.cols === 2 ? "grid-cols-2" : "grid-cols-1",
                )}
              >
                {activeConfig.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.title}
                      href={item.href}
                      data-slot="dropdown-item"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-start gap-3 rounded-xl p-2.5 transition-colors hover:bg-surface-lovable"
                    >
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", item.tint)}>
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 text-sm font-semibold leading-tight text-ink">
                          {item.title}
                          {item.badge ? <span className="rounded-full bg-[#eeebfb] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wide text-[#5540b8]">{item.badge}</span> : null}
                        </span>
                        <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{item.desc}</span>
                      </span>
                    </a>
                  );
                })}
              </div>
              {activeConfig.footer ? (
                <a
                  href={activeConfig.footer.href}
                  data-slot="dropdown-footer"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center justify-between border-t border-border bg-surface-lovable/70 px-4 py-2.5 text-xs font-medium text-ink transition-colors hover:bg-accent-soft hover:text-accent-foreground"
                >
                  <span>{activeConfig.footer.label}</span>
                  <ArrowRight className="size-3.5" />
                </a>
              ) : null}
            </div>
          </div>
        ) : null}
      </nav>

      {mobileOpen && (
        <div className="border-t border-border bg-background px-5 pb-5 md:hidden">
          <ul className="flex flex-col py-2">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={() => setMobileOpen(false)} className="block py-3 text-ink">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="border-t border-border py-3">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">New · Free tools</p>
            <div className="mt-1 grid gap-1">
              {PRODUCT_ITEMS.slice(0, 2).map((item) => (
                <a key={item.title} href={item.href} onClick={() => setMobileOpen(false)} className="flex items-center justify-between rounded-lg px-2 py-2 text-sm text-ink hover:bg-surface-lovable">
                  <span>{item.title}</span><span className="rounded-full bg-accent-soft px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-accent-foreground">New</span>
                </a>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline" className="flex-1 rounded-full">
              <a href="/login">Sign in</a>
            </Button>
            <Button asChild variant="primary" className="flex-1 rounded-full">
              <a href="/register">Get started free</a>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
