import type { Metadata } from "next";
import { DocsShell } from "@/components/docs/docs-shell";
import { getDocPage } from "@/lib/docs-data";

export const metadata: Metadata = {
  title: "Error Reference · Docs",
  description: "Sparlby API error envelope and error code reference.",
};

export default async function DocsErrorCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const page = getDocPage("errors")!;
  return <DocsShell page={page} highlightedErrorCode={code} />;
}
