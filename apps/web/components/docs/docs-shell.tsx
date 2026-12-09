"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Check, Menu, Search, X } from "@/components/landing/lovable/icons";
import { Button } from "@/components/ui/button";
import { DOC_GROUPS, DOC_PAGES, getAdjacentDocPages, type DocPage } from "@/lib/docs-data";
import { cn } from "@/lib/utils";

function MethodBadge({ method }: { method: "GET" | "POST" | "PATCH" | "DELETE" }) {
  const tone =
    method === "GET"
      ? "bg-ok-bg text-ok"
      : method === "POST"
        ? "bg-accent-soft text-accent-foreground"
        : method === "PATCH"
          ? "bg-warn-bg text-warn"
          : "bg-danger-bg text-danger";
  return (
    <span className={cn("inline-flex w-14 shrink-0 justify-center rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold", tone)}>
      {method}
    </span>
  );
}

function CopyCodeBlock({ code, lang, filename }: { code: string; lang: string; filename?: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore clipboard errors in restricted contexts */
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-border bg-[#292323] text-[#f8f1e5] shadow-card">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 font-mono text-[11px] text-[#cbbeb5]">
        <span>{filename ?? lang}</span>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-[#f8f1e5] transition-colors hover:bg-white/10"
        >
          {copied ? <Check className="size-3 text-[#6cc391]" /> : null}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function DocsShell({
  page,
  highlightedErrorCode,
}: {
  page: DocPage;
  highlightedErrorCode?: string;
}) {
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const { prev, next } = getAdjacentDocPages(page.slug);

  const filteredPages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DOC_PAGES;
    return DOC_PAGES.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.sections.some((s) => s.title.toLowerCase().includes(q)),
    );
  }, [query]);

  const sidebarContent = (
    <div className="flex flex-col gap-5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter docs…"
          aria-label="Filter documentation"
          className="h-8 w-full rounded-lg border border-border bg-card pl-8 pr-3 text-xs text-ink placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
      </div>

      <nav aria-label="Documentation sections" className="space-y-5">
        {DOC_GROUPS.map((group) => {
          const items = filteredPages.filter((p) => p.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group}>
              <p className="px-2 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {group}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const active = item.slug === page.slug;
                  const href = item.slug === "overview" ? "/docs" : `/docs/${item.slug}`;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={href}
                        data-slot="docs-nav-item"
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "block rounded-lg px-2.5 py-1.5 text-sm transition-colors",
                          active
                            ? "bg-accent-soft font-medium text-accent-foreground"
                            : "text-muted-foreground hover:bg-surface-lovable hover:text-ink",
                        )}
                      >
                        {item.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="sparlby-landing min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-md p-1.5 text-ink hover:bg-surface-lovable lg:hidden"
              aria-label="Toggle documentation menu"
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
            <Link href="/" data-slot="wordmark" className="inline-flex items-center gap-2">
              <Image src="/brand/sparlby-mark.png" alt="" width={28} height={28} className="size-7 object-contain" />
              <span className="font-display text-xl font-bold lowercase tracking-tight text-ink">sparlby</span>
            </Link>
            <span className="rounded-md bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-medium text-accent-foreground">
              Docs
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/llms.txt"
              className="hidden rounded-md border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-ink sm:inline-flex"
            >
              llms.txt
            </a>
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild variant="primary" size="sm">
              <Link href="/register">Get started free</Link>
            </Button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="border-b border-border bg-background px-4 py-4 lg:hidden">
          {sidebarContent}
        </div>
      )}

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[240px_minmax(0,1fr)_200px]">
        <aside className="hidden lg:block">
          <div className="sticky top-20">{sidebarContent}</div>
        </aside>

        <main className="min-w-0">
          {highlightedErrorCode ? (
            <div className="mb-6 rounded-xl border border-primary/30 bg-accent-soft px-4 py-3 text-sm text-accent-foreground">
              Showing documentation for error code <code className="font-mono font-semibold">{highlightedErrorCode}</code>.
            </div>
          ) : null}

          <div className="border-b border-border pb-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary">{page.group}</p>
            <h1 className="mt-2 font-display text-4xl leading-tight text-ink sm:text-5xl">{page.title}</h1>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">{page.description}</p>
          </div>

          <div className="mt-8 space-y-10">
            {page.sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-20">
                <h2 className="font-display text-2xl text-ink">{section.title}</h2>
                <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-muted-foreground">
                  {section.body.map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                  {section.steps ? (
                    <ol className="list-decimal space-y-2 pl-5">
                      {section.steps.map((step) => <li key={step}>{step}</li>)}
                    </ol>
                  ) : null}
                </div>

                {section.figure ? (
                  <figure className="mt-4">
                    <Image
                      src={section.figure.src}
                      alt={section.figure.alt}
                      width={section.figure.width}
                      height={section.figure.height}
                      unoptimized
                      className="h-auto w-full rounded-xl border border-border"
                    />
                    <figcaption className="mt-2 text-sm text-muted-foreground">{section.figure.caption}</figcaption>
                  </figure>
                ) : null}

                {section.links ? (
                  <ul className="mt-3 space-y-1 text-sm">
                    {section.links.map((link) => (
                      <li key={link.href}><Link className="font-medium underline" href={link.href}>{link.label}</Link></li>
                    ))}
                  </ul>
                ) : null}

                {section.callout ? (
                  <div
                    className={cn(
                      "mt-4 rounded-xl border p-4 text-sm",
                      section.callout.tone === "warn"
                        ? "border-warn/30 bg-warn-bg text-ink"
                        : "border-primary/25 bg-accent-soft text-accent-foreground",
                    )}
                  >
                    <p className="font-semibold">{section.callout.title}</p>
                    <p className="mt-1 opacity-90">{section.callout.text}</p>
                  </div>
                ) : null}

                {section.endpoints ? (
                  <div className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                    {section.endpoints.map((ep) => (
                      <div key={`${ep.method}-${ep.path}`} className="flex flex-wrap items-center gap-3 px-4 py-3">
                        <MethodBadge method={ep.method} />
                        <code className="font-mono text-xs text-ink">{ep.path}</code>
                        <span className="ml-auto text-xs text-muted-foreground">{ep.summary}</span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {section.table ? (
                  <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-card">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-border bg-surface-lovable font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        <tr>
                          {section.table.headers.map((h) => (
                            <th key={h} className="px-4 py-2.5 font-medium">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {section.table.rows.map((row, rIdx) => {
                          const isHighlighted = highlightedErrorCode && row[0] === highlightedErrorCode;
                          return (
                            <tr key={rIdx} className={isHighlighted ? "bg-accent-soft/70" : undefined}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={cn(
                                    "px-4 py-2.5 align-top",
                                    cIdx === 0 ? "font-mono text-xs font-medium text-ink" : "text-muted-foreground",
                                  )}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : null}

                {section.code ? (
                  <CopyCodeBlock
                    code={section.code.content}
                    lang={section.code.lang}
                    filename={section.code.filename}
                  />
                ) : null}
              </section>
            ))}
          </div>

          <div className="mt-14 grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
            {prev ? (
              <Link
                href={prev.slug === "overview" ? "/docs" : `/docs/${prev.slug}`}
                data-slot="docs-pager"
                className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
              >
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Previous</p>
                <p className="mt-1 font-medium text-ink">← {prev.title}</p>
              </Link>
            ) : (
              <div />
            )}
            {next ? (
              <Link
                href={`/docs/${next.slug}`}
                data-slot="docs-pager"
                className="rounded-xl border border-border bg-card p-4 text-right transition-colors hover:border-primary/40"
              >
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Next</p>
                <p className="mt-1 inline-flex items-center gap-1 font-medium text-ink">
                  {next.title} <ArrowRight className="size-3.5" />
                </p>
              </Link>
            ) : null}
          </div>
        </main>

        <aside className="hidden lg:block">
          <div className="sticky top-20 space-y-4 border-l border-border pl-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              On this page
            </p>
            <ul className="space-y-2 text-xs">
              {page.sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-muted-foreground transition-colors hover:text-primary">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
            <div className="border-t border-border pt-4">
              <a
                href="/llms.txt"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground hover:text-primary"
              >
                View /llms.txt →
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
