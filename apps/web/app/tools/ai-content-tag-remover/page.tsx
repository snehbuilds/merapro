import type { Metadata } from "next";
import { SparlbyHeader } from "@/components/landing/lovable/SparlbyProvablyHero";
import { Footer } from "@/components/landing/lovable/Closing";
import { AiContentTagRemover } from "@/components/tools/ai-content-tag-remover";

export const metadata: Metadata = {
  title: "AI Content Tag Remover — Free browser tool",
  description: "Remove common embedded image metadata locally in your browser and download a clean copy.",
};

export default function AiContentTagRemoverPage() {
  return <><SparlbyHeader /><AiContentTagRemover /><Footer /></>;
}
