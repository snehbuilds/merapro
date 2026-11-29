import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

/*
 * Sign-in, registration and onboarding: restrained editorial card on the Warm
 * Cream canvas with subtle grid lines and clickable Sparlby wordmark.
 */
export default function EntryLayout({ children }: { children: ReactNode }) {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="sparlby-landing relative grid min-h-screen place-items-center overflow-hidden bg-[#f8f1e5] px-4 py-12 text-[#292323] outline-none"
    >
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-70" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-[#edab9e]/25 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative z-10 grid w-full max-w-[440px] gap-6">
        <Link
          href="/"
          aria-label="Sparlby home"
          className="mx-auto flex items-center justify-center gap-2.5 font-display text-2xl font-bold lowercase tracking-[-0.03em] text-[#292323] transition-opacity hover:opacity-80"
        >
          <Image src="/brand/sparlby-mark.png" alt="" width={34} height={34} className="size-8.5 object-contain" />
          sparlby
        </Link>
        {children}
        <p className="text-center font-mono text-[11px] tracking-wide text-[#766a6a]">
          Version-bound approvals · Row-level workspace isolation
        </p>
      </div>
    </main>
  );
}
