"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons";
import type { IconName } from "@/components/icons/paths";
import { cn } from "@/lib/utils";

export interface SettingsTabItem {
  id: string;
  href: (slug: string) => string;
  label: string;
  icon: IconName;
  description: string;
}

export const SETTINGS_TABS: readonly SettingsTabItem[] = [
  {
    id: "general",
    href: (slug) => `/w/${slug}/settings/general`,
    label: "General",
    icon: "settings",
    description: "Workspace profile, publishing defaults, and danger zone",
  },
  {
    id: "ai",
    href: (slug) => `/w/${slug}/settings/ai`,
    label: "AI & Media",
    icon: "bolt",
    description: "LLM providers, model selection, and media generation spend",
  },
  {
    id: "integrations",
    href: (slug) => `/w/${slug}/settings/integrations`,
    label: "Integrations",
    icon: "link",
    description: "Custom social OAuth apps and Telegram bot connection",
  },
  {
    id: "developer",
    href: (slug) => `/w/${slug}/settings/developer`,
    label: "Developer",
    icon: "hash",
    description: "API access keys and outgoing webhook subscriptions",
  },
  {
    id: "security",
    href: (slug) => `/w/${slug}/settings/security`,
    label: "Security",
    icon: "alert",
    description: "Second-factor enforcement policies and security alerts",
  },
  {
    id: "notifications",
    href: (slug) => `/w/${slug}/settings/notifications`,
    label: "Data & Alerts",
    icon: "dl",
    description: "Activity digests, workspace data exports, and privacy",
  },
];

export function SettingsNav({ slug }: { slug: string }) {
  const pathname = usePathname();

  return (
    <div className="sticky top-(--topbar-h) z-10 border-b border-border bg-background/95 px-6 backdrop-blur-md max-rail:px-4">
      <nav
        aria-label="Settings categories"
        className="-mb-px flex gap-1 overflow-x-auto [scrollbar-width:none] [-webkit-overflow-scrolling:touch]"
      >
        {SETTINGS_TABS.map((tab) => {
          const target = tab.href(slug);
          const isGeneral = tab.id === "general";
          const isActive =
            pathname === target ||
            (isGeneral && (pathname === `/w/${slug}/settings` || pathname === `/w/${slug}/settings/`));

          return (
            <Link
              key={tab.id}
              href={target}
              aria-current={isActive ? "page" : undefined}
              title={tab.description}
              className={cn(
                "group flex items-center gap-2 border-b-2 px-3.5 py-2.5 font-label text-xs font-semibold tracking-wide uppercase transition-colors whitespace-nowrap",
                isActive
                  ? "border-accent text-accent"
                  : "border-transparent text-fg-subtle hover:border-border-strong hover:text-ink",
              )}
            >
              <Icon
                name={tab.icon}
                size="sm"
                className={cn(
                  "transition-colors",
                  isActive ? "text-accent" : "text-fg-subtle group-hover:text-ink",
                )}
              />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
