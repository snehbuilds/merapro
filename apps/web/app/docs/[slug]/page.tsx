import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsShell } from "@/components/docs/docs-shell";
import { DOC_PAGES, getDocPage } from "@/lib/docs-data";

export function generateStaticParams() {
  return DOC_PAGES.filter((p) => p.slug !== "overview").map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = getDocPage(slug);
  if (!page) return { title: "Documentation" };
  return {
    title: `${page.title} · Docs`,
    description: page.description,
  };
}

export default async function DocsSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getDocPage(slug);
  if (!page) notFound();
  return <DocsShell page={page} />;
}
