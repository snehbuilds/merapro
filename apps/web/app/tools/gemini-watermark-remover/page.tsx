import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Script from "next/script";
import { headers } from "next/headers";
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
    <div className="min-h-screen bg-[#f8f1e5]">
      <SparlbyHeader />
      <style dangerouslySetInnerHTML={{ __html: tool.styles }} />
      <style>{`@media (min-width: 768px) {
        [data-slot="provably-header"] nav > ul { display: flex !important; }
        [data-slot="provably-header"] nav > div:last-of-type { display: flex !important; }
        [data-slot="provably-header"] nav > div:last-of-type a { display: inline-flex !important; }
        [data-slot="provably-header"] nav > ul a, [data-slot="provably-header"] nav > ul button { border: 0 !important; background: transparent !important; border-radius: 999px !important; padding: 8px 14px !important; color: #292323 !important; font: 500 14.5px/1.2 Manrope, system-ui, sans-serif !important; }
        [data-slot="provably-header"] nav > ul button:hover, [data-slot="provably-header"] nav > ul button[aria-expanded="true"] { background: #f9e4df !important; }
      }`}</style>
      <div className="gemini-react-tool" dangerouslySetInnerHTML={{ __html: tool.body }} />
      <Script id="gemini-watermark-remover-script" nonce={nonce} strategy="afterInteractive">
        {tool.script}
      </Script>
    </div>
  );
}
