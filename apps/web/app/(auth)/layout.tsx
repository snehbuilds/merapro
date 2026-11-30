import { ArrowLeft, CheckCircle2, PenLine, ShieldCheck, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

const HIGHLIGHTS = [
  {
    icon: Sparkles,
    title: "One source, distinct voices",
    desc: "11 specialized agents turn one researched brief into platform-native post sets.",
  },
  {
    icon: CheckCircle2,
    title: "Version-bound human sign-off",
    desc: "Approve from Telegram, WhatsApp, or the web. Any edit revokes the token.",
  },
  {
    icon: ShieldCheck,
    title: "Zero-LLM deterministic publisher",
    desc: "Staggered delivery across accounts with PostgreSQL Row-Level Security.",
  },
] as const;

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="sparlby-landing grid min-h-screen bg-[#f8f1e5] text-[#292323] outline-none lg:grid-cols-2"
    >
      {/* Left: Warm Cream editorial canvas */}
      <section
        aria-label="About Sparlby"
        className="relative hidden flex-col justify-between overflow-hidden bg-[#f8f1e5] p-10 xl:p-14 lg:flex"
      >
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-70" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-[#edab9e]/30 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-24 -bottom-28 h-80 w-80 rounded-full bg-[#a51d35]/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex items-center justify-between">
          <Link
            href="/"
            aria-label="Sparlby home"
            className="inline-flex items-center gap-2.5 font-display text-2xl font-bold lowercase tracking-[-0.03em] text-[#292323] transition-opacity hover:opacity-80"
          >
            <Image src="/brand/sparlby-mark.png" alt="" width={36} height={36} className="size-9 object-contain" />
            sparlby
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e5dac8] bg-[#fffcf7]/80 px-3.5 py-1.5 text-xs font-medium text-[#5a4f4f] transition-colors hover:border-[#d3c4ae] hover:text-[#292323]"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to site
          </Link>
        </div>

        <div className="relative my-auto max-w-lg py-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#edab9e]/70 bg-[#f9e4df] px-3 py-1 font-mono text-[10.5px] font-semibold tracking-[0.16em] text-[#701024] uppercase">
            <PenLine className="size-3 text-[#a51d35]" aria-hidden="true" /> Small spark · Big reach
          </span>

          <h2 className="mt-5 font-display text-4xl leading-[1.05] font-bold tracking-tight text-[#292323] xl:text-5xl">
            Create once.
            <br />
            <span className="text-[#a51d35]">Fly everywhere.</span>
          </h2>

          <p className="mt-4 text-base leading-relaxed text-[#5a4f4f]">
            Research industry stories, tailor every account’s voice, and keep human approval at the center of every
            published post.
          </p>

          <ul className="mt-8 grid gap-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-2xl border border-[#e5dac8] bg-[#fffcf7]/85 p-4 shadow-[0_1px_2px_rgba(41,35,35,0.03)]"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#f9e4df] text-[#a51d35]">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#292323]">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#5a4f4f]">{item.desc}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative flex items-center justify-between border-t border-[#e5dac8] pt-5 font-mono text-[11px] text-[#766a6a]">
          <span>© {new Date().getFullYear()} Sparlby Technologies</span>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-[#292323]">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[#292323]">
              Terms
            </Link>
            <Link href="/security" className="hover:text-[#292323]">
              Security
            </Link>
          </div>
        </div>
      </section>

      {/* Right: Soft Porcelain form panel */}
      <div className="flex min-h-screen flex-col items-center justify-center border-[#e5dac8] bg-[#fffcf7] px-4 py-10 sm:px-8 lg:border-l">
        <div className="grid w-full max-w-[420px] gap-6">
          <Link
            href="/"
            aria-label="Sparlby home"
            className="mx-auto flex items-center justify-center gap-2.5 font-display text-2xl font-bold lowercase tracking-[-0.03em] text-[#292323] transition-opacity hover:opacity-80 lg:hidden"
          >
            <Image src="/brand/sparlby-mark.png" alt="" width={34} height={34} className="size-8.5 object-contain" />
            sparlby
          </Link>
          {children}
          <p className="text-center font-mono text-[11px] tracking-wide text-[#766a6a]">
            Version-bound approvals · Row-level workspace isolation
          </p>
        </div>
      </div>
    </main>
  );
}
