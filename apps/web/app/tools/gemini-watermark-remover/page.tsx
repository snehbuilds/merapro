import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Script from "next/script";
import { headers } from "next/headers";
import { Footer } from "@/components/landing/lovable/Closing";
import { SparlbyHeader } from "@/components/landing/lovable/SparlbyProvablyHero";

export const metadata: Metadata = {
  title: "Gemini Watermark Remover — Sparlby Tools",
  description: "Remove the visible Gemini sparkle locally in your browser.",
};

function readToolHtml() {
  const source = readFileSync(join(process.cwd(), "lib/tools/gemini-watermark-remover.source.txt"), "utf8");
  const styles = [...source.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((match) => match[1]).join("\n");
  const scripts = [...source.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
  const bodyMatch = source.match(/<body[^>]*>([\s\S]*?)<script>/);
  const body = (bodyMatch?.[1] ?? "").replace(/<nav class="site-nav"[\s\S]*?<\/nav>/, "");
  return { styles, body, script: scripts[0] ?? "" };
}

export default async function GeminiWatermarkRemoverPage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const tool = readToolHtml();

  return (
    <>
      <SparlbyHeader />
      <style dangerouslySetInnerHTML={{ __html: `@scope (.gemini-react-tool) { ${tool.styles} }` }} />
      <main className="gemini-react-tool min-h-screen bg-[#f8f1e5]" dangerouslySetInnerHTML={{ __html: tool.body }} />
      <Footer />
      <Script id="gemini-watermark-remover-script" nonce={nonce} strategy="afterInteractive">
        {tool.script}
      </Script>
    </>
  );
}
