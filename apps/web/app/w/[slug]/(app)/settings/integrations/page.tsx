import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SocialOAuthPanel } from "@/components/settings/social-oauth-panel";
import { TelegramBotPanel } from "@/components/settings/telegram-bot-panel";
import { Notice } from "@/components/ui/notice";
import { Panel, PanelBody, PanelHead } from "@/components/ui/panel";
import { getSession, getWorkspaceDetail } from "@/lib/api/server";
import { findBySlug, isAdminRole } from "@/lib/workspace";

export const metadata: Metadata = { title: "Integrations Settings" };

export default async function IntegrationsSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const here = `/w/${slug}/settings/integrations`;
  const session = await getSession(here);
  const workspace = findBySlug(session.workspaces, slug);
  if (!workspace) notFound();

  const detail = await getWorkspaceDetail(workspace.id, here);
  const isAdmin = isAdminRole(detail.role);

  return (
    <>
      {isAdmin ? (
        <>
          <SocialOAuthPanel key={workspace.id} workspaceId={workspace.id} archived={detail.archived} />
          <TelegramBotPanel
            key={`telegram-${workspace.id}`}
            workspaceId={workspace.id}
            slug={workspace.slug}
            archived={detail.archived}
          />
        </>
      ) : (
        <Panel>
          <PanelHead title="Workspace Integrations" />
          <PanelBody>
            <Notice>Only workspace owners and admins can configure custom OAuth apps and Telegram bot integrations.</Notice>
          </PanelBody>
        </Panel>
      )}
    </>
  );
}
