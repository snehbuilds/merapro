import type { Metadata } from "next";
import { MfaRecovery } from "@/components/auth/mfa-recovery";

export const metadata: Metadata = { title: "Reset two-step verification", robots: { index: false, follow: false } };

export default function RecoverMfaPage() { return <MfaRecovery />; }
