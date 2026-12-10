"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Bookmark, Film, Heart, ImageIcon, MessageCircle, Pause, Play, Send } from "lucide-react";
import { PlatformMark } from "@/components/icons";
import { Newspaper } from "./icons";
import { Reveal, SectionHeading } from "./Reveal";
import { cn } from "@/lib/utils";

const voices = [
  {
    id: "linkedin" as const,
    name: "LinkedIn",
    handle: "@sparlby",
    tone: "Analytical, operator-focused",
    limit: "Long-form",
    body: "Sparlby is live — a new multi-agent publishing platform built for teams running multiple accounts.\n\nThree things change immediately:\n1. Eleven typed agents turn one researched brief into distinct, platform-native post sets\n2. Every post requires a version-bound human sign-off via Telegram or WhatsApp\n3. A deterministic, zero-LLM publisher staggers delivery across accounts\n\nCreate once. Fly everywhere — at sparlby.com.",
    tags: ["#Sparlby", "#SocialPublishing"],
  },
  {
    id: "x" as const,
    name: "X",
    handle: "@sparlby",
    tone: "Punchy, thread opener",
    limit: "≤ 280 chars",
    body: "Meet Sparlby — small spark, big reach.\n\n11 typed agents draft bespoke posts per account. Version-bound Telegram & WhatsApp approvals. Zero-LLM deterministic publishing.\n\nCreate once. Fly everywhere 👇",
    tags: ["#sparlby"],
  },
  {
    id: "threads" as const,
    name: "Threads",
    handle: "@sparlby",
    tone: "Conversational",
    limit: "Casual",
    body: "Cross-posting identical copy everywhere never feels native. Sparlby takes one story and authors a fresh voice for every account — and nothing ships until a human taps Approve.",
    tags: [],
  },
  {
    id: "bluesky" as const,
    name: "Bluesky",
    handle: "@sparlby",
    tone: "Plain, source-first",
    limit: "≤ 300 chars",
    body: "Introducing Sparlby (sparlby.com): multi-agent social publishing with PostgreSQL Row-Level Security, MCP server support, and signed human approvals on every post.",
    tags: [],
  },
  {
    id: "facebook" as const,
    name: "Facebook",
    handle: "Sparlby",
    tone: "Community-first",
    limit: "Narrative",
    body: "Say hello to Sparlby — create once, fly everywhere.\n\nMonitor your favorite feeds, let specialized agents draft tailored posts for every community you manage, and approve each version in one tap from Telegram or WhatsApp.",
    tags: ["#Sparlby", "#CreatorTools"],
  },
  {
    id: "instagram" as const,
    name: "Instagram",
    handle: "@sparlby",
    tone: "Visual caption",
    limit: "Reel + Image",
    body: "Small spark. Big reach. ✨\n\nInside Sparlby:\n→ Distinct voices for every platform\n→ One-tap Telegram & WhatsApp sign-off\n→ Staggered publishing + instant kill switch\n\nGet started free at sparlby.com.",
    tags: ["#Sparlby", "#ContentWorkflow", "#MultiAgent"],
  },
  {
    id: "youtube" as const,
    name: "YouTube",
    handle: "Sparlby",
    tone: "Video publishing",
    limit: "Private first",
    body: "Sparlby turns one researched story into an approved YouTube video brief.\n\nTitle, description, visibility, audience and synthetic-content disclosure are reviewed before upload. The final publish remains a human decision.",
    tags: ["#Sparlby", "#YouTube"],
  },
];

const COMING_SOON: { id: string; name: string; icon: ReactNode }[] = [
  {
    id: "reddit",
    name: "Reddit",
    icon: (
      <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
        <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm5.8 11.4a1.5 1.5 0 0 1-1.9 1.4 6.2 6.2 0 0 1-7.8 0 1.5 1.5 0 1 1-1.6-2.5 5.4 5.4 0 0 1 4.8-2.3l.8-3.8a.4.4 0 0 1 .5-.3l2.7.6a1.1 1.1 0 1 1-.2.8l-2.3-.5-.7 3.1a5.4 5.4 0 0 1 4.6 2.3 1.5 1.5 0 0 1 1.3 1.2Zm-8-1.4a1 1 0 1 0 1 1 1 1 0 0 0-1-1Zm4.4 0a1 1 0 1 0 1 1 1 1 0 0 0-1-1Zm-4 3.2a.4.4 0 0 0 0 .6 3.5 3.5 0 0 0 3.6 0 .4.4 0 1 0-.4-.7 2.7 2.7 0 0 1-2.8 0 .4.4 0 0 0-.4.1Z" />
      </svg>
    ),
  },
  {
    id: "wordpress",
    name: "WordPress",
    icon: (
      <svg viewBox="0 0 24 24" className="size-5 fill-current" aria-hidden="true">
        <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm-8.5 10a8.5 8.5 0 0 1 1-4l3.5 9.6A8.5 8.5 0 0 1 3.5 12Zm8.5 8.5a8.4 8.4 0 0 1-2.4-.3l2.5-7.4 2.6 7.1a8.4 8.4 0 0 1-2.7.6Zm1.2-12.5c.5 0 1-.1 1-.1.5-.1.4-.7 0-.7 0 0-1.4.1-2.3.1-.8 0-2.2-.1-2.2-.1-.5 0-.5.7 0 .7 0 0 .4.1.9.1l1.3 3.6-1.9 5.6L7.5 8c.5 0 1-.1 1-.1.5-.1.4-.7 0-.7 0 0-1.4.1-2.3.1h-.5A8.5 8.5 0 0 1 19 8.2a2.2 2.2 0 0 0-.4 0 1.8 1.8 0 0 0-1.7 1.9c0 .9.5 1.6 1 2.5.4.7.9 1.6.9 2.9 0 .9-.3 1.9-.8 3.3l-1.1 3.5Zm3.8 10.6 2.6-7.5a7.9 7.9 0 0 0 .7-3.1c0-.3 0-.6-.1-.9A8.5 8.5 0 0 1 17 18.6Z" />
      </svg>
    ),
  },
];

function PlatformMediaPreview({
  platformId,
  igFormat,
  setIgFormat,
  reelPlaying,
  setReelPlaying,
}: {
  platformId: (typeof voices)[number]["id"];
  igFormat: "reel" | "image";
  setIgFormat: (f: "reel" | "image") => void;
  reelPlaying: boolean;
  setReelPlaying: (fn: (p: boolean) => boolean) => void;
}) {
  if (platformId === "linkedin") {
    return (
      <div className="mt-5 overflow-hidden rounded-xl border border-border bg-background shadow-card">
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          <Image
            src="/brand/sparlby-li-card.jpg"
            alt="Sparlby LinkedIn editorial illustration with sparrow and capacity planning charts"
            fill
            sizes="(max-width: 768px) 100vw, 680px"
            className="object-cover"
          />
        </div>
        <div className="flex items-center justify-between border-t border-border bg-card px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
          <span>Article Cover · 1200 × 627</span>
          <span className="rounded bg-accent-soft px-2 py-0.5 text-[10px] font-medium text-accent-foreground">
            Media Agent · LinkedIn
          </span>
        </div>
      </div>
    );
  }

  if (platformId === "x") {
    return (
      <div className="mt-5 overflow-hidden rounded-xl border border-border bg-[#292323] shadow-card">
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          <Image
            src="/brand/sparlby-x-card.jpg"
            alt="Sparlby X thread illustration with soaring sparrow and spark trails"
            fill
            sizes="(max-width: 768px) 100vw, 680px"
            className="object-cover"
          />
        </div>
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 font-mono text-[11px] text-[#cbbeb5]">
          <span>Thread Hero Card · 1600 × 900</span>
          <span className="rounded bg-[#A51D35] px-2 py-0.5 text-[10px] font-medium text-[#FFFCF7]">
            Media Agent · X
          </span>
        </div>
      </div>
    );
  }

  if (platformId === "threads") {
    return (
      <div className="mt-5 grid gap-4 sm:grid-cols-[200px_1fr]">
        <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-border bg-[#F8F1E5] p-6 shadow-card">
          <svg viewBox="0 0 200 200" className="absolute inset-0 size-full" aria-hidden="true">
            <circle cx="100" cy="100" r="82" fill="none" stroke="#EDAB9E" strokeWidth="1.5" strokeDasharray="6 6" />
            <circle cx="100" cy="100" r="56" fill="#F9E4DF" />
            <circle cx="148" cy="52" r="14" fill="#EDAB9E" opacity="0.6" />
            <circle cx="48" cy="144" r="10" fill="#A51D35" opacity="0.18" />
          </svg>
          <Image src="/brand/sparlby-mark.png" alt="Sparlby Threads visual" width={88} height={88} className="relative z-10 size-20 object-contain" />
        </div>
        <div className="flex flex-col justify-between rounded-xl border border-border bg-background p-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-primary">Threads Square Card</p>
            <p className="mt-2 text-xs leading-relaxed text-ink">
              Warm 1:1 conversational graphic tuned for Threads feed pacing with organic Blush Coral framing.
            </p>
          </div>
          <span className="mt-3 w-fit rounded bg-accent-soft px-2 py-0.5 font-mono text-[10px] text-accent-foreground">
            1080 × 1080 · Media Agent
          </span>
        </div>
      </div>
    );
  }

  if (platformId === "bluesky") {
    return (
      <div className="mt-5 overflow-hidden rounded-xl border border-border bg-[#F8F1E5] shadow-card">
        <div className="relative flex aspect-[16/7] items-center justify-between overflow-hidden px-6 py-5">
          <svg viewBox="0 0 400 160" className="pointer-events-none absolute inset-0 size-full opacity-55" aria-hidden="true">
            <path d="M40 120 L130 50 L230 95 L340 35" fill="none" stroke="#EDAB9E" strokeWidth="2" />
            <circle cx="40" cy="120" r="5" fill="#A51D35" />
            <circle cx="130" cy="50" r="6" fill="#701024" />
            <circle cx="230" cy="95" r="5" fill="#A51D35" />
            <circle cx="340" cy="35" r="7" fill="#EDAB9E" />
          </svg>
          <div className="relative z-10 max-w-sm">
            <p className="font-mono text-[10px] uppercase tracking-wider text-primary">Source-First Link Card</p>
            <p className="mt-1 font-display text-xl leading-snug text-ink">
              Sparlby Launches Multi-Agent Publishing with Signed Human Approvals
            </p>
            <p className="mt-1 font-mono text-[10px] text-muted-foreground">sparlby.com · release announcement</p>
          </div>
          <Image src="/brand/sparlby-mark.png" alt="" width={64} height={64} className="relative z-10 hidden size-16 shrink-0 object-contain sm:block" />
        </div>
      </div>
    );
  }

  if (platformId === "facebook") {
    return (
      <div className="mt-5 overflow-hidden rounded-xl border border-border bg-[#292323] text-[#F8F1E5] shadow-card">
        <div className="relative flex aspect-[16/7] items-center justify-between overflow-hidden px-6 py-5">
          <svg viewBox="0 0 400 160" className="pointer-events-none absolute inset-0 size-full opacity-30" aria-hidden="true">
            <rect x="24" y="100" width="70" height="45" rx="4" fill="#EDAB9E" />
            <rect x="110" y="84" width="84" height="61" rx="4" fill="#A51D35" />
            <rect x="210" y="96" width="76" height="49" rx="4" fill="#EDAB9E" />
          </svg>
          <div className="relative z-10 max-w-md">
            <span className="rounded-full bg-[#A51D35] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#FFFCF7]">
              Platform Launch
            </span>
            <p className="mt-2 font-display text-2xl leading-tight text-[#FFFCF7]">
              Create once, fly everywhere — with human sign-off on every post.
            </p>
          </div>
          <Image src="/brand/sparlby-mark.png" alt="" width={64} height={64} className="relative z-10 hidden size-16 shrink-0 object-contain sm:block" />
        </div>
      </div>
    );
  }

  // Instagram: interactive Reel / Post image preview
  return (
    <div className="mt-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="inline-flex rounded-lg border border-border bg-background p-0.5 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setIgFormat("reel")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors",
              igFormat === "reel" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-ink",
            )}
          >
            <Film className="size-3" /> Reel
          </button>
          <button
            type="button"
            onClick={() => setIgFormat("image")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors",
              igFormat === "image" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-ink",
            )}
          >
            <ImageIcon className="size-3" /> Post image
          </button>
        </div>
        <span className="font-mono text-[10px] text-muted-foreground">
          {igFormat === "reel" ? "9:16 · 0:24 Reel" : "4:5 · Feed image"}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-[240px_1fr]">
        <div
          className={cn(
            "group relative overflow-hidden rounded-2xl border border-border bg-[#292323] shadow-card",
            igFormat === "reel" ? "aspect-[9/14]" : "aspect-[4/5]",
          )}
        >
          <Image
            src="/brand/sparlby-ig-reel.jpg"
            alt="Sparlby Instagram visual featuring a minimalist sparrow flying above solar panels and battery storage"
            fill
            sizes="260px"
            className={cn(
              "object-cover transition-transform duration-[6000ms] ease-out",
              igFormat === "reel" && reelPlaying ? "scale-110" : "scale-100",
            )}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#292323]/85 via-transparent to-[#292323]/30" />

          {igFormat === "reel" ? (
            <>
              <div className="absolute inset-x-3 top-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 font-mono text-[10px] text-[#FFFCF7] backdrop-blur-sm">
                  <Film className="size-2.5 text-[#EDAB9E]" /> Reel
                </span>
                <button
                  type="button"
                  onClick={() => setReelPlaying((p) => !p)}
                  aria-label={reelPlaying ? "Pause reel preview" : "Play reel preview"}
                  className="grid size-7 place-items-center rounded-full bg-black/50 text-[#FFFCF7] backdrop-blur-sm transition-colors hover:bg-[#A51D35]"
                >
                  {reelPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                </button>
              </div>

              <div className="absolute right-2.5 bottom-12 flex flex-col items-center gap-3 text-[#FFFCF7]">
                <Heart className="size-4 drop-shadow" />
                <MessageCircle className="size-4 drop-shadow" />
                <Send className="size-4 drop-shadow" />
                <Bookmark className="size-4 drop-shadow" />
              </div>

              <div className="absolute inset-x-3 bottom-3">
                <p className="font-mono text-[10px] font-semibold text-[#EDAB9E]">@sparlby</p>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#FFFCF7]">
                  Meet Sparlby: 11 typed agents, one-tap approvals, staggered publishing.
                </p>
                <div className="mt-2 h-0.5 w-full overflow-hidden rounded-full bg-white/25">
                  <div
                    className={cn(
                      "h-full rounded-full bg-[#EDAB9E] transition-all duration-1000",
                      reelPlaying ? "w-2/3" : "w-1/3",
                    )}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between text-[#FFFCF7]">
              <span className="rounded-full bg-black/45 px-2 py-0.5 font-mono text-[10px] backdrop-blur-sm">1080 × 1350</span>
              <span className="rounded-full bg-[#A51D35] px-2 py-0.5 font-mono text-[10px]">Media Agent</span>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-border bg-background p-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-primary">
              {igFormat === "reel" ? "Reel script & visual" : "Feed visual brief"}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink">
              {igFormat === "reel"
                ? "Auto-assembled 24s vertical Reel with Sparlby brand motion, voiceover hook, and burned-in captions."
                : "Custom Sparlby editorial artwork sized to 1080 × 1350 with high-contrast cream & cherry palette."}
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[10px] text-muted-foreground">
            <span className="rounded border border-border bg-card px-2 py-0.5">Safe margins ✓</span>
            <span className="rounded border border-border bg-card px-2 py-0.5">Brand palette ✓</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Voices() {
  const [active, setActive] = useState(0);
  const [igFormat, setIgFormat] = useState<"reel" | "image">("reel");
  const [reelPlaying, setReelPlaying] = useState(true);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const v = voices[active] ?? voices[0]!;
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (active + d + voices.length) % voices.length;
    setActive(n);
    tabs.current[n]?.focus();
  };

  return (
    <section id="product" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
      <span id="voices" className="relative -top-24 block" aria-hidden="true" />
      <SectionHeading
        eyebrow="One source, distinct voices"
        title={
          <>
            Not cross-posting. <span className="whitespace-nowrap text-primary">Re-authoring.</span>
          </>
        }
        body="Every target account gets its own post set, written for its platform, audience and tone. The same researched story never goes out as a blind duplicate."
      />
      <Reveal delay={120} className="mt-14 grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-primary">
            <Newspaper className="h-4 w-4" /> Source story
          </div>
          <p className="mt-3 font-display text-2xl leading-tight text-ink">
            Sparlby launches multi-agent publishing with version-bound human sign-off
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Picked up from the Sparlby launch brief. Researched, cross-checked and handed to the Writer agent as one source.
          </p>

          <div role="tablist" aria-label="Target platform" className="mt-6 grid grid-cols-3 gap-2" onKeyDown={onKey}>
            {voices.map((x, i) => (
              <button
                key={x.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                role="tab"
                id={`tab-${x.id}`}
                aria-selected={i === active}
                aria-controls="voice-panel"
                tabIndex={i === active ? 0 : -1}
                onClick={() => setActive(i)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-center transition-all",
                  i === active
                    ? "border-primary bg-card text-ink shadow-card ring-1 ring-primary/20"
                    : "border-border/70 bg-card/60 text-muted-foreground hover:border-primary/35 hover:bg-card hover:text-ink",
                )}
              >
                <PlatformMark
                  platform={x.id}
                  size="lg"
                  decorative
                  className={i === active ? "text-primary" : "text-muted-foreground"}
                />
                <span className="text-xs font-medium">{x.name}</span>
              </button>
            ))}

          </div>

          <div role="list" aria-label="Coming soon platforms" className="mt-2 grid grid-cols-3 gap-2">
            {COMING_SOON.map((item) => (
              <div
                key={item.id}
                role="listitem"
                className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-background/60 px-2 py-2.5 text-center opacity-75"
              >
                <span className="text-muted-foreground">{item.icon}</span>
                <span className="text-[11px] font-medium text-ink">{item.name}</span>
                <span className="rounded-full bg-accent-soft px-1.5 py-0.5 font-mono text-[9px] font-medium text-accent-foreground">
                  Soon
                </span>
              </div>
            ))}
          </div>
        </div>

        <div id="voice-panel" role="tabpanel" aria-labelledby={`tab-${v.id}`} className="rounded-xl border border-border bg-card p-6 shadow-card sm:p-8">
          <div key={v.id} className="animate-swap">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full border border-border bg-background p-1.5">
                  <Image src="/brand/sparlby-mark.png" alt="" width={28} height={28} className="h-7 w-7 object-contain" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{v.handle}</p>
                  <p className="text-xs text-muted-foreground">{v.name} post set · draft v1</p>
                </div>
              </div>
              <div className="flex gap-2 font-mono text-[11px]">
                <span className="rounded bg-accent-soft px-2 py-1 text-accent-foreground">{v.tone}</span>
                <span className="rounded border border-border px-2 py-1 text-muted-foreground">{v.limit}</span>
              </div>
            </div>
            <p className="mt-6 whitespace-pre-line text-[15px] leading-relaxed text-ink">{v.body}</p>
            <PlatformMediaPreview
              platformId={v.id}
              igFormat={igFormat}
              setIgFormat={setIgFormat}
              reelPlaying={reelPlaying}
              setReelPlaying={setReelPlaying}
            />
            {v.tags.length > 0 && <p className="mt-4 text-sm text-primary">{v.tags.join(" ")}</p>}
            <p className="mt-8 font-mono text-[11px] text-muted-foreground">
              {v.body.length} characters · unique to this account · awaiting approval
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
