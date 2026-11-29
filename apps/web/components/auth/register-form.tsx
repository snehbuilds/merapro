"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { sessionRegister } from "@/lib/api/browser";
import { formErrors } from "@/lib/api/errors";

const FIELDS = ["display_name", "email", "password"] as const;
type RegisterField = (typeof FIELDS)[number];

/*
 * The API decides password policy (422 password_too_short / password_breached
 * / password_matches_email, 409/422 email_taken); its messages show inline
 * under the field they name.
 */
export function RegisterForm({ next, loginHref }: { next: string; loginHref: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RegisterField, string>>>({});
  const [formError, setFormError] = useState<string[]>([]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setPending(true);
    setFieldErrors({});
    setFormError([]);
    const result = await sessionRegister({
      display_name: String(data.get("display_name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      password: String(data.get("password") ?? ""),
    });
    if (result.ok) {
      router.replace(next);
      router.refresh();
      return;
    }
    setPending(false);
    const split = formErrors(result.error, FIELDS);
    setFieldErrors(split.fields);
    setFormError(split.form);
  }

  return (
    <section
      aria-labelledby="register-title"
      className="overflow-hidden rounded-2xl border border-[#e5dac8] bg-[#fffcf7] shadow-[0_24px_48px_-20px_rgba(41,35,35,0.12)]"
    >
      <div className="grid gap-5 p-7 sm:p-8">
        <div className="grid gap-1.5">
          <span className="inline-flex w-fit items-center rounded-full bg-[#f9e4df] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.14em] text-[#701024] uppercase">
            Get started free
          </span>
          <h1 id="register-title" className="font-display text-2xl font-bold tracking-tight text-[#292323]">
            Create your account
          </h1>
          <p className="text-sm text-[#5a4f4f]">You can create or join a workspace in the next step.</p>
        </div>
        <form className="grid gap-4" onSubmit={onSubmit} noValidate>
          {formError.length > 0 ? (
            <Notice tone="danger" role="alert">
              {formError.join(" ")}
            </Notice>
          ) : null}
          <Field label="Your name" error={fieldErrors.display_name}>
            <Input
              name="display_name"
              autoComplete="name"
              placeholder="Alex Rivera"
              required
              maxLength={120}
              autoFocus
              className="h-11 rounded-xl border-[#d3c4ae] bg-[#fffcf7] px-3.5"
            />
          </Field>
          <Field label="Email" error={fieldErrors.email}>
            <Input
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              required
              className="h-11 rounded-xl border-[#d3c4ae] bg-[#fffcf7] px-3.5"
            />
          </Field>
          <Field
            label="Password"
            hint="At least 12 characters. Not your email, and not a password seen in a known breach."
            error={fieldErrors.password}
          >
            <div className="relative">
              <Input
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={12}
                className="h-11 rounded-xl border-[#d3c4ae] bg-[#fffcf7] pr-10 pl-3.5"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 grid w-10 place-items-center text-[#766a6a] hover:text-[#292323]"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>
          <Button
            type="submit"
            variant="primary"
            disabled={pending}
            className="mt-1 h-11 w-full rounded-xl bg-[#a51d35] font-semibold text-[#fffcf7] hover:bg-[#701024]"
          >
            {pending ? "Creating account…" : "Create account"}
          </Button>
        </form>
      </div>
      <div className="border-t border-[#e5dac8] bg-[#f4ece0]/60 px-7 py-4 text-center text-sm text-[#5a4f4f] sm:px-8">
        Already have an account?{" "}
        <Link href={loginHref} className="font-semibold text-[#a51d35] underline-offset-4 hover:underline">
          Sign in
        </Link>
      </div>
    </section>
  );
}
