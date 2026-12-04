import type { Metadata } from "next";
import { PlatformAdminConsole } from "@/components/platform-admin/platform-admin-console";

export const metadata: Metadata = {
  title: "Platform admin | Sparlby",
  robots: { index: false, follow: false },
};

export default function PlatformAdminPage() {
  return <PlatformAdminConsole />;
}
