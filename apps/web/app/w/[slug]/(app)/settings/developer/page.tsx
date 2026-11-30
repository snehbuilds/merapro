import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApiKeysPanel } from "@/components/settings/api-keys-panel";
import { WebhooksPanel } from "@/components/settings/integrations-panels";
import { Notice } from "@/components/ui/notice";
import { Panel, PanelBody, PanelHead } from "@/components/ui/panel";
import { getApiKeys, getSession, getWorkspaceDetail, optional } from "@/lib/api/server";
import { findBySlug, isAdminRole } from "@/lib/workspace";

export const metadata: Metadata = { title: "Developer Settings" };

export default async function DeveloperSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const here = `/w/${slug}/settings/developer`;
  const session = await getSession(here);
  const workspace = findBySlug(session.workspaces, slug);
  if (!workspace) notFound();

  const detail = await getWorkspaceDetail(workspace.id, here);
  const isAdmin = isAdminRole(detail.role);
  const keys = isAdmin ? await optional(getApiKeys(workspace.id, here)) : undefined;

  return (
    <>
      {isAdmin ? (
        <>
          <ApiKeysPanel
            workspaceId={workspace.id}
            keys={keys ?? []}
            tz={workspace.timezone}
            archived={workspace.archived}
          />
          <WebhooksPanel workspaceId={workspace.id} archived={workspace.archived} />
        </>
      ) : (
        <Panel>
          <PanelHead title="API keys & Webhooks" />
          <PanelBody>
            <Notice>Only owners and admins can create or revoke API keys and configure webhooks for this workspace.</Notice>
          </PanelBody>
        </Panel>
      )}
    </>
  );
}
