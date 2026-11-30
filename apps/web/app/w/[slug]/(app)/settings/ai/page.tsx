import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { mediaSpend } from "@sparlby/sdk";
import { LLMSettingsPanel } from "@/components/settings/llm-settings-panel";
import { MediaSpendPanel } from "@/components/settings/media-spend-panel";
import { getSession, getWorkspaceDetail, optional, serverClient, unwrap } from "@/lib/api/server";
import { findBySlug, isAdminRole } from "@/lib/workspace";

export const metadata: Metadata = { title: "AI & Media Settings" };

export default async function AISettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const here = `/w/${slug}/settings/ai`;
  const session = await getSession(here);
  const workspace = findBySlug(session.workspaces, slug);
  if (!workspace) notFound();

  const client = await serverClient();
  const path = { workspace_id: workspace.id };
  const [detail, spend] = await Promise.all([
    getWorkspaceDetail(workspace.id, here),
    optional(unwrap(mediaSpend({ client, path }), here)),
  ]);
  const isAdmin = isAdminRole(detail.role);

  return (
    <>
      <LLMSettingsPanel workspaceId={workspace.id} canEdit={isAdmin} />
      {spend ? <MediaSpendPanel workspaceId={workspace.id} spend={spend} canEdit={isAdmin && !workspace.archived} /> : null}
    </>
  );
}
