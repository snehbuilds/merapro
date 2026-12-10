import type { Metadata } from "next";
import { Footer } from "@/components/landing/lovable/Closing";
import { SparlbyHeader } from "@/components/landing/lovable/SparlbyProvablyHero";
import { HashtagCaptionGenerator } from "@/components/tools/hashtag-caption-generator";

export const metadata: Metadata = {
  title: "Free Hashtag & Caption Generator",
  description: "Generate editable social captions and hashtags from a post idea or image, locally in your browser.",
};

export default function HashtagCaptionGeneratorPage() {
  return <><SparlbyHeader /><HashtagCaptionGenerator /><Footer /></>;
}
