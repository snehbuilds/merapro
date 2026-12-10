import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Captions, Hash, ImageDown, Sparkles } from "lucide-react";
import { Nav } from "@/components/landing/lovable/Nav";
import { Footer } from "@/components/landing/lovable/Closing";

export const metadata: Metadata = {
  title: "Sparlby Tools — Free creator utilities",
  description: "Private, browser-first tools from Sparlby for cleaning and preparing your media.",
};

const tools = [
  {
    title: "AI Content Tag Remover",
    description: "Create a clean image copy locally by removing common EXIF, XMP, and software metadata.",
    href: "/tools/ai-content-tag-remover",
    icon: ImageDown,
  },
  {
    title: "Gemini Watermark Remover",
    description: "Remove the visible Gemini sparkle from images and short videos without uploading your files.",
    href: "/tools/gemini-watermark-remover",
    icon: Sparkles,
    requiresDocumentNavigation: true,
  },
  {
    title: "Kinetic Captions",
    description: "Animate captions on your video from pasted text or an SRT file. Preview and export locally.",
    href: "/tools/kinetic-captions",
    icon: Captions,
    requiresDocumentNavigation: true,
  },
  {
    title: "Hashtag & Caption Generator",
    description: "Turn a post idea or image into editable captions and copy-ready hashtags locally.",
    href: "/tools/hashtag-caption-generator",
    icon: Hash,
    requiresDocumentNavigation: true,
  },
];

export default function ToolsPage() {
  return (
    <div className="sparlby-landing min-h-screen bg-background text-foreground">
      <Nav />
      <main>
        <section className="mx-auto max-w-7xl px-5 pb-16 pt-20 sm:px-8 lg:pb-24 lg:pt-28">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-primary">Sparlby tools · New</p>
          <h1 className="mt-4 max-w-4xl font-display text-5xl leading-[0.98] tracking-[-0.06em] sm:text-7xl">Small utilities. Same Sparlby care.</h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">Private, browser-first tools for creators. Your files stay on your device, and every tool follows the same calm, human-friendly Sparlby workflow.</p>
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {tools.map(({ title, description, href, icon: Icon, requiresDocumentNavigation }) => {
              // A new document applies the destination's media policy and script nonce.
              const ToolLink = requiresDocumentNavigation ? "a" : Link;
              return (
                <ToolLink key={href} href={href} className="group rounded-3xl border border-border bg-card p-7 shadow-card transition hover:-translate-y-1 hover:shadow-lift sm:p-9">
                  <div className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent-foreground"><Icon className="size-6" /></div>
                  <div className="mt-8 flex items-start justify-between gap-4">
                    <div><span className="mb-2 inline-flex rounded-full bg-[#eeebfb] px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#5540b8]">New · Free</span><h2 className="font-display text-3xl tracking-tight">{title}</h2></div>
                    <ArrowRight className="mt-1 size-5 shrink-0 transition-transform group-hover:translate-x-1" />
                  </div>
                  <p className="mt-4 max-w-lg leading-7 text-muted-foreground">{description}</p>
                </ToolLink>
              );
            })}
          </div>
        </section>
        <section className="border-y border-border bg-card px-5 py-16 sm:px-8 lg:py-20">
          <div className="mx-auto max-w-7xl"><h2 className="font-display text-3xl tracking-tight sm:text-4xl">Built around your control.</h2><p className="mt-3 max-w-2xl leading-7 text-muted-foreground">No account required. No hidden upload step. Sparlby tools are designed to be useful on their own and trustworthy alongside the publishing workspace.</p></div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
