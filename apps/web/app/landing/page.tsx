import type { Metadata } from "next";
import { LandingView } from "@/components/landing";

export const metadata: Metadata = {
  title: { absolute: "Sparlby — Small spark. Big reach." },
  description:
    "Create once. Fly everywhere. Research stories, write distinct posts per account, and publish only after signed human approval.",
};

export default function LandingRoutePage() {
  return <LandingView />;
}
