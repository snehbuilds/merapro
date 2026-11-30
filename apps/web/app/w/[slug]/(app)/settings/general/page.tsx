import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DangerZonePanel, WorkspaceDefaultsPanel, WorkspaceProfilePanel } from "@/components/settings/workspace-panels";
import { getSession, getWorkspaceDetail } from "@/lib/api/server";
import { readLevelSettings } from "@/lib/level-settings";
import { findBySlug, isAdminRole } from "@/lib/workspace";

export const metadata: Metadata = { title: "General Settings" };

export default async function GeneralSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const here = `/w/${slug}/settings/general`;
  const session = await getSession(here);
  const workspace = findBySlug(session.workspaces, slug);
  if (!workspace) notFound();

  const detail = await getWorkspaceDetail(workspace.id, here);
  const isAdmin = isAdminRole(detail.role);
  const rawSettings: unknown = detail.settings;
  const settings = rawSettings && typeof rawSettings === "object" ? readLevelSettings(rawSettings) : null;
  const view = {
    id: detail.id,
    name: detail.name,
    slug: detail.slug,
    timezone: detail.timezone,
    workspace_type: detail.workspace_type,
    archived: detail.archived,
  };

  return (
    <>
      <WorkspaceProfilePanel workspace={view} canEdit={isAdmin} />
      <WorkspaceDefaultsPanel workspace={view} settings={settings} canEdit={isAdmin} />
      <DangerZonePanel workspace={view} canArchive={isAdmin} canDelete={detail.role === "owner"} />
    </>
  );
}
