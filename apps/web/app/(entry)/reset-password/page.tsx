import type { Metadata } from "next";
import { ResetPassword } from "@/components/auth/password-recovery";

export const metadata: Metadata = { title: "Reset password", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function ResetPasswordPage() {
  return <ResetPassword />;
}
