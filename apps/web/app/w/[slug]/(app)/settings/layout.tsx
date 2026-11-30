import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SettingsNav } from "@/components/settings/settings-nav";
import { Topbar } from "@/components/shell/topbar";
import { getSession } from "@/lib/api/server";
import { SCREENS } from "@/lib/nav";
import { findBySlug } from "@/lib/workspace";

export const metadata: Metadata = { title: SCREENS.settings.title };

export default async function SettingsLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getSession(`/w/${slug}/settings`);
  const workspace = findBySlug(session.workspaces, slug);
  if (!workspace) notFound();

  return (
    <>
      <Topbar title={SCREENS.settings.title} sub={`${workspace.name} workspace`} />
      <SettingsNav slug={slug} />
      <main id="main" tabIndex={-1} className="grid flex-1 content-start gap-3.5 p-6 outline-none max-rail:p-4">
        {children}
      </main>
    </>
  );
}
