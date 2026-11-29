import type { Metadata } from "next";
import { DocsShell } from "@/components/docs/docs-shell";
import { getDocPage } from "@/lib/docs-data";

export const metadata: Metadata = {
  title: "Documentation",
  description: "Sparlby documentation — platform architecture, REST API, MCP server, TypeScript SDK, and llms.txt.",
};

export default function DocsIndexPage() {
  const page = getDocPage("overview")!;
  return <DocsShell page={page} />;
}
