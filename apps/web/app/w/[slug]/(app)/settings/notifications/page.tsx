import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { securityStatus } from "@sparlby/sdk";
import { DigestPanel, ExportsPanel, MyDataPanel } from "@/components/settings/integrations-panels";
import { getSession, getWorkspaceDetail, optional, serverClient, unwrap } from "@/lib/api/server";
import { findBySlug, isAdminRole } from "@/lib/workspace";

export const metadata: Metadata = { title: "Data & Alerts Settings" };

export default async function NotificationsSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const here = `/w/${slug}/settings/notifications`;
  const session = await getSession(here);
  const workspace = findBySlug(session.workspaces, slug);
  if (!workspace) notFound();

  const client = await serverClient();
  const [detail, security] = await Promise.all([
    getWorkspaceDetail(workspace.id, here),
    optional(unwrap(securityStatus({ client }), here)),
  ]);
  const isAdmin = isAdminRole(detail.role);

  return (
    <>
      <DigestPanel workspaceId={workspace.id} timezone={workspace.timezone} />
      {isAdmin ? <ExportsPanel workspaceId={workspace.id} timezone={workspace.timezone} /> : null}
      {security ? (
        <MyDataPanel passwordSet={security.password_set !== false} mfaEnabled={Boolean(security.mfa_enabled)} />
      ) : null}
    </>
  );
}
