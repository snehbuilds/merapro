import type { Metadata } from "next";
import { SparlbyHeader } from "@/components/landing/lovable/SparlbyProvablyHero";

export const metadata: Metadata = {
  title: "Gemini Watermark Remover — Sparlby Tools",
  description: "Remove the visible Gemini sparkle locally in your browser.",
};

export default function GeminiWatermarkRemoverPage() {
  return (
    <div className="min-h-screen bg-[#f8f1e5]">
      <SparlbyHeader />
      <iframe
        title="Gemini Watermark Remover"
        src="/tools/gemini-watermark-remover.html?embedded=1"
        className="block h-[2800px] w-full border-0"
      />
    </div>
  );
}
