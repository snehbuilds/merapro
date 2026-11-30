"use client";

import { ArrowRight } from "./icons";
import { Button } from "@/components/ui/button";
import { Parallax, Reveal } from "./Reveal";
import { Wordmark, navLinks } from "./Nav";
import { principles } from "./Principles";

export function FinalCta() {
  return (
    <section className="px-5 pb-24 sm:px-8">
      <Reveal className="lovable-inverse relative mx-auto max-w-7xl overflow-hidden rounded-2xl px-6 py-16 text-center sm:px-12 sm:py-24">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-gradient-accent opacity-40 blur-3xl" aria-hidden />
        <h2 className="relative mx-auto max-w-3xl font-display text-4xl leading-[1.05] sm:text-6xl">Every account its own voice. Every post a human&apos;s call.</h2>
        <p className="relative mx-auto mt-5 max-w-xl text-background/70">Set up your workspace, connect your feeds and accounts, and keep the final say.</p>
        <div className="relative mt-9 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" variant="primary" className="group"><a href="/register">Get started free <ArrowRight className="transition-transform group-hover:translate-x-0.5" /></a></Button>
          <Button asChild size="lg" variant="ghost" className="text-background hover:bg-background/10 hover:text-background"><a href="/login">Sign in</a></Button>
        </div>
      </Reveal>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div><Wordmark /><p className="mt-4 max-w-xs text-sm text-muted-foreground">Multi-agent social publishing with human approval at its core.</p></div>
        <nav aria-label="Footer">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Navigate</p>
          <ul className="mt-4 space-y-2 text-sm">
            {navLinks.map((l) => <li key={l.href}><a href={l.href} className="text-ink hover:text-primary">{l.label}</a></li>)}
            <li><a href="/llms.txt" className="text-ink hover:text-primary">llms.txt</a></li>
            <li><a href="/login" className="text-ink hover:text-primary">Sign in</a></li>
            <li><a href="/register" className="text-ink hover:text-primary">Get started free</a></li>
          </ul>
        </nav>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Principles</p>
          <ul className="mt-4 space-y-2 text-sm text-ink">{principles.map((p) => <li key={p.t}>{p.t}</li>)}</ul>
        </div>
        <nav aria-label="Legal">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Legal</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li><a href="/privacy" className="text-ink hover:text-primary">Privacy Policy</a></li>
            <li><a href="/terms" className="text-ink hover:text-primary">Terms of Service</a></li>
            <li><a href="/cookies" className="text-ink hover:text-primary">Cookie Policy</a></li>
            <li><a href="/security" className="text-ink hover:text-primary">Security</a></li>
            <li><a href="/data-deletion" className="text-ink hover:text-primary">Data Deletion</a></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-border"><p className="mx-auto max-w-7xl px-5 py-6 font-mono text-[11px] text-muted-foreground sm:px-8">© {new Date().getFullYear()} Sparlby by <a href="https://sparlby.com" target="_blank" rel="noopener noreferrer" className="text-ink hover:text-primary"><b>Sparlby Technologies</b></a> ❤️ </p></div>
      <div className="relative overflow-hidden px-5 pt-4 pb-8 sm:px-8" aria-hidden="true">
        <Parallax speed={-0.1} className="pointer-events-none mx-auto flex max-w-7xl items-baseline justify-center select-none [mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.95)_25%,transparent_95%)] blur-[0.4px]">
          <span
            className="font-display text-[clamp(4.5rem,18vw,13rem)] font-bold lowercase leading-[0.92] tracking-[-0.04em] text-ink/10"
          >
            sparlby
          </span>
          <span className="ml-[0.06em] inline-block shrink-0 text-[clamp(4.5rem,18vw,13rem)] size-[0.128em] rounded-full bg-[#a51d35]" />
        </Parallax>
      </div>
    </footer>
  );
}

