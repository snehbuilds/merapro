import Image from "next/image";
import type { ReactNode } from "react";

/*
 * Sign-in, registration and onboarding. No mockup exists for these (docs/12
 * F3 note), so they stay restrained: one centred panel on the cream canvas,
 * the Sparlby mark and lowercase wordmark, no clutter.
 */
export default function EntryLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" tabIndex={-1} className="grid min-h-screen place-items-center px-4 py-11 outline-none">
      <div className="grid w-full max-w-[400px] gap-6">
        <div
          aria-hidden="true"
          className="flex items-center justify-center gap-2.5 font-display text-2xl font-bold lowercase tracking-tight text-deep-cherry text-fg"
        >
          <Image src="/brand/sparlby-mark.png" alt="" width={32} height={32} className="size-8 object-contain" />
          sparlby
        </div>
        {children}
      </div>
    </main>
  );
}
