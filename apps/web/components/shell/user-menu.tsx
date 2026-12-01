"use client";

import Link from "next/link";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { SendVerification } from "@/components/auth/send-verification";
import { Icon } from "@/components/icons";
import { useTheme } from "@/hooks/use-theme";
import { sessionLogout } from "@/lib/api/browser";
import { THEME_PALETTES, type ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { roleLabel } from "@/lib/workspace";
import { useShell } from "./shell-provider";

/*
 * The rail's user row (sparlby.css .rail__foot .user), made a menu button: the
 * signed-in user, their role in this workspace, and Sign out. Opens upwards
 * because it sits at the foot of the rail. WAI-ARIA menu button: Enter/Space/
 * ArrowUp/ArrowDown open and focus the first item; Esc closes and returns
 * focus; Tab closes.
 */
export function UserMenu() {
  const { user, workspace } = useShell();
  const { preference, palette, setPreference, setPalette } = useTheme();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (open) rootRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  function close(restoreFocus: boolean) {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }

  function onButtonKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
    }
  }

  function onMenuKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "Tab") {
      setOpen(false);
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])'));
      if (items.length === 0) return;
      const at = items.indexOf(document.activeElement as HTMLElement);
      const next =
        e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : e.key === "ArrowDown" ? (at + 1) % items.length : (at - 1 + items.length) % items.length;
      items[next]?.focus();
    }
  }

  async function signOut() {
    setBusy(true);
    setFailed(false);
    const result = await sessionLogout();
    if (!result.ok) {
      // The cookies are cleared server-side whatever the API said; only a
      // network failure lands here.
      setBusy(false);
      setFailed(true);
      return;
    }
    router.replace("/login");
    router.refresh();
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`${user.name}, ${roleLabel(workspace.role)}. Account menu`}
        onClick={() => (open ? close(false) : setOpen(true))}
        onKeyDown={onButtonKey}
        className="flex w-full items-center gap-2 rounded-md px-1 py-0.5 text-left text-caption text-rail-fg hover:bg-rail-hover hover:text-rail-hi"
      >
        {user.avatarUrl && !avatarFailed ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={user.avatarUrl}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setAvatarFailed(true)}
            className="size-[22px] shrink-0 rounded-full object-cover"
          />
        ) : (
          <b
            aria-hidden="true"
            className="grid size-[22px] shrink-0 place-items-center rounded-full bg-rail-active text-[10.5px] font-semibold text-rail-hi"
          >
            {user.initials}
          </b>
        )}
        <span className="min-w-0 truncate">{user.name}</span>
        <span className="ml-auto font-label text-2xs tracking-[0.08em] text-rail-subtle uppercase">
          {roleLabel(workspace.role)}
        </span>
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Account"
          onKeyDown={onMenuKey}
          className="absolute left-0 bottom-full z-40 mb-1.5 w-64 max-w-[calc(100vw-2rem)] rounded-lg border border-rail-border bg-rail-bg p-1.5 shadow-popover outline-none"
        >
          <div className="flex items-center justify-between gap-2 border-b border-rail-border/60 px-2 pt-1 pb-2">
            <span className="min-w-0 flex-1 truncate font-mono text-2xs text-rail-subtle" title={user.email}>
              {user.email}
            </span>
            {user.emailVerified ? null : (
              <span className="shrink-0 rounded-[3px] border border-rail-border bg-rail-active/60 px-1.5 py-0.5 font-label text-[10px] font-medium tracking-[0.08em] text-rail-fg uppercase">
                Unverified
              </span>
            )}
          </div>
          <div className="border-b border-rail-border/60 px-2 py-2">
            <div className="mb-1.5 font-label text-[10px] font-semibold tracking-[0.12em] text-rail-subtle uppercase">
              Appearance
            </div>
            <div
              role="group"
              aria-label="Color mode"
              className="grid grid-cols-3 gap-1 rounded-md bg-rail-hover/80 p-0.5"
            >
              {(
                [
                  { id: "light", label: "Light", icon: "sun" },
                  { id: "system", label: "System", icon: "dashboard" },
                  { id: "dark", label: "Dark", icon: "moon" },
                ] as const satisfies readonly {
                  id: ThemePreference;
                  label: string;
                  icon: "sun" | "dashboard" | "moon";
                }[]
              ).map((mode) => {
                const active = preference === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPreference(mode.id)}
                    className={cn(
                      "flex h-6 items-center justify-center gap-1 rounded-[5px] px-1.5 text-2xs font-medium transition-colors",
                      active
                        ? "bg-rail-active text-rail-hi shadow-xs"
                        : "text-rail-subtle hover:text-rail-hi",
                    )}
                  >
                    <Icon name={mode.icon} size="sm" />
                    {mode.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 mb-1 font-label text-[10px] font-semibold tracking-[0.12em] text-rail-subtle uppercase">
              Theme
            </div>
            <div role="group" aria-label="Color theme" className="grid gap-0.5">
              {THEME_PALETTES.map((item) => {
                const active = palette === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPalette(item.id)}
                    className={cn(
                      "flex h-7 items-center gap-2 rounded-md px-2 text-left text-caption transition-colors",
                      active
                        ? "bg-rail-active font-medium text-rail-hi"
                        : "text-rail-fg hover:bg-rail-hover hover:text-rail-hi",
                    )}
                  >
                    <span className="flex shrink-0 items-center -space-x-1" aria-hidden="true">
                      {item.swatches.map((hex, i) => (
                        <span
                          key={`${item.id}-${i}`}
                          className="size-3 rounded-full ring-1 ring-rail-bg"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{item.name}</span>
                    {active ? <Icon name="check" size="sm" className="shrink-0 text-rail-accent" /> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-0.5 pt-1">
            {user.emailVerified ? null : <SendVerification surface="rail" />}
            <Link
              href={`/w/${workspace.slug}/security`}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex h-7 items-center gap-2.5 rounded-md px-2 text-left text-body text-rail-fg hover:bg-rail-active hover:text-rail-hi focus-visible:bg-rail-active focus-visible:text-rail-hi"
            >
              <Icon name="settings" size="sm" className="text-rail-subtle" />
              Your security
            </Link>
            <button
              type="button"
              role="menuitem"
              disabled={busy}
              onClick={signOut}
              className={cn(
                "flex h-7 items-center gap-2.5 rounded-md px-2 text-left text-body text-rail-fg",
                "hover:bg-rail-active hover:text-rail-hi focus-visible:bg-rail-active focus-visible:text-rail-hi",
                "disabled:opacity-55",
              )}
            >
              <Icon name="arrow" size="sm" className="text-rail-subtle" />
              {busy ? "Signing out…" : "Sign out"}
            </button>
            {failed ? (
              <p role="alert" className="px-2 pb-1 text-2xs text-rail-subtle">
                Couldn&apos;t reach Sparlby. Try again.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
