import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSecondFactorPolicy } from "@sparlby/sdk";
import { WorkspaceAccessNotice } from "@/components/security/workspace-access-notice";
import { SecurityAlertsPanel } from "@/components/settings/integrations-panels";
import { SecondFactorPanel } from "@/components/settings/second-factor-panel";
import { getSession, getWorkspaceDetail, optional, serverClient, unwrap } from "@/lib/api/server";
import { findBySlug, isAdminRole } from "@/lib/workspace";

export const metadata: Metadata = { title: "Security Settings" };

export default async function SecuritySettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const here = `/w/${slug}/settings/security`;
  const session = await getSession(here);
  const workspace = findBySlug(session.workspaces, slug);
  if (!workspace) notFound();

  const client = await serverClient();
  const path = { workspace_id: workspace.id };
  const [detail, sfPolicy] = await Promise.all([
    getWorkspaceDetail(workspace.id, here),
    optional(unwrap(getSecondFactorPolicy({ client, path }), here)),
  ]);
  const isAdmin = isAdminRole(detail.role);

  return (
    <>
      {isAdminRole(workspace.role) && !isAdmin ? <WorkspaceAccessNotice slug={slug} /> : null}
      {sfPolicy ? (
        <SecondFactorPanel
          workspaceId={workspace.id}
          policy={sfPolicy.data}
          canEdit={isAdmin && !workspace.archived}
          isOwner={detail.role === "owner"}
        />
      ) : null}
      {isAdmin ? <SecurityAlertsPanel workspaceId={workspace.id} timezone={workspace.timezone} /> : null}
    </>
  );
}
