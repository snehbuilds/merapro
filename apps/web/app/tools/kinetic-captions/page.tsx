import type { Metadata } from "next";
import { Footer } from "@/components/landing/lovable/Closing";
import { SparlbyHeader } from "@/components/landing/lovable/SparlbyProvablyHero";
import { KineticCaptions } from "@/components/tools/kinetic-captions";

export const metadata: Metadata = {
  title: "Free Kinetic Captions",
  description: "Add animated captions to a video with pasted text or an SRT file. Preview and export locally in your browser.",
};

export default function KineticCaptionsPage() {
  return (
    <>
      <SparlbyHeader />
      <KineticCaptions />
      <Footer />
    </>
  );
}
