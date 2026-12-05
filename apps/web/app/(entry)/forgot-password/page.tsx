import type { Metadata } from "next";
import { ForgotPassword } from "@/components/auth/password-recovery";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return <ForgotPassword />;
}
