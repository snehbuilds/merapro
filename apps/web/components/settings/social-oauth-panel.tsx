"use client";

import { clearOauthApp, listOauthApps, saveOauthApp, type OAuthAppOut } from "@sparlby/sdk";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { Panel, PanelBody, PanelHead } from "@/components/ui/panel";
import { SkeletonRows } from "@/components/ui/skeleton";
import { browserApi, settle } from "@/lib/api/browser";

const PROVIDERS = {
  linkedin: "LinkedIn",
  meta: "Facebook and Instagram",
  threads: "Threads",
  x: "X",
  youtube: "YouTube",
};

const PROVIDER_HELP = {
  linkedin: { url: "https://www.linkedin.com/developers/apps", steps: [
    "Create a LinkedIn developer app and associate it with the LinkedIn Page you manage.",
    "Open the app's Auth section. Copy the Client ID and Client Secret into Sparlby below.",
    "Add every Sparlby redirect URL shown below to the app's authorized redirect URLs.",
    "Request the LinkedIn products and permissions your publishing use case needs. Save the app, then connect the account in Social Accounts.",
  ] },
  meta: { url: "https://developers.facebook.com/apps/", steps: [
    "Create a Meta developer app for the Facebook Page or Instagram professional account you manage.",
    "Enable the Facebook Login and relevant Page or Instagram products for your use case.",
    "Copy the App ID and App Secret from app settings into Sparlby below.",
    "Add every Sparlby redirect URL shown below to Facebook Login's valid OAuth redirect URIs, then connect the account in Social Accounts.",
  ] },
  threads: { url: "https://developers.facebook.com/apps/", steps: [
    "Create a Meta developer app with the Threads use case and configure the Threads API.",
    "Copy the Threads App ID and Threads App Secret from its app settings into Sparlby below.",
    "Add every Sparlby redirect URL shown below to the Threads redirect or callback URLs.",
    "Save the app, complete any platform review required for your users, then connect Threads in Social Accounts.",
  ] },
  x: { url: "https://developer.x.com/en/portal/dashboard", steps: [
    "Create an X developer project and app with the access level needed for your use case.",
    "Enable OAuth 2.0 user authentication and set the app permissions required to publish.",
    "Add every Sparlby redirect URL shown below as an app callback URL.",
    "Copy the OAuth 2.0 Client ID and Client Secret into Sparlby below, save, then connect the account in Social Accounts.",
  ] },
  youtube: { url: "https://console.cloud.google.com/auth/clients", steps: [
    "In Google Cloud Console, create or select a project. In APIs & Services → Library, enable YouTube Data API v3.",
    "In Google Auth Platform, set up Branding and Audience for the consent screen. If your app is in Testing, add the Google account that manages the YouTube channel as a test user.",
    "Under Data Access, add the YouTube scopes youtube.readonly and youtube.upload.",
    "In Clients, select Create client → Web application. Paste the callback URL shown above into Authorized redirect URIs and create the client.",
    "Copy the Client ID and Client secret into the fields below and save. Then go to Accounts → Connect account → YouTube, choose the channel, and grant both permissions.",
  ] },
};

export function SocialOAuthPanel({ workspaceId, archived }: { workspaceId: string; archived: boolean }) {
  const [apps, setApps] = useState<OAuthAppOut[]>();
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const result = await settle(listOauthApps({
        client: browserApi,
        path: { workspace_id: workspaceId },
        signal: controller.signal,
      }));
      if (controller.signal.aborted) return;
      if (result.ok) setApps(result.data.data);
      else setLoadFailed(true);
    }
    void load();
    return () => controller.abort();
  }, [workspaceId]);

  return (
    <Panel>
      <PanelHead title="Social OAuth apps" />
      <PanelBody className="grid gap-4">
        <p className="text-sm text-fg-muted">
          Connect accounts directly from Accounts when a shared Sparlby app is available.
          An owner or admin can optionally use a different developer app for this workspace.{" "}
          <Link className="font-medium underline" href="/docs/social-oauth">OAuth setup guide</Link>
        </p>
        {loadFailed ? <Notice tone="danger">Could not load social app settings. Refresh to retry.</Notice> : null}
        {!apps && !loadFailed ? <SkeletonRows rows={4} label="Loading social app settings" /> : null}
        {apps?.map((app) => (
          <OAuthAppForm key={app.provider} app={app} workspaceId={workspaceId} archived={archived} />
        ))}
      </PanelBody>
    </Panel>
  );
}

function OAuthAppForm({ app, workspaceId, archived }: { app: OAuthAppOut; workspaceId: string; archived: boolean }) {
  const [source, setSource] = useState(app.source);
  const [busy, setBusy] = useState(false);
  const [confirmingRemoval, setConfirmingRemoval] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean }>();
  const isMetaApp = app.provider === "meta" || app.provider === "threads";
  const isYouTube = app.provider === "youtube";
  const titleId = `${app.provider}-oauth-title`;
  const path = { workspace_id: workspaceId, provider: app.provider };

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || archived) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setFeedback(undefined);
    const result = await settle(saveOauthApp({
      client: browserApi,
      path,
      body: {
        client_id: String(values.get("client_id") ?? "").trim(),
        client_secret: String(values.get("client_secret") ?? "").trim(),
      },
    }));
    if (result.ok) {
      form.reset();
      setSource("workspace");
      setFeedback({ message: "Saved. Connect a new account or reconnect an existing one to use this app." });
    } else {
      setFeedback({ message: "Could not save credentials. Check your access and try again.", error: true });
    }
    setBusy(false);
  }

  async function remove(form: HTMLFormElement | null) {
    if (busy || archived) return;
    setBusy(true);
    setFeedback(undefined);
    const result = await settle(clearOauthApp({ client: browserApi, path }));
    if (result.ok) {
      form?.reset();
      setSource(result.data.source);
      setConfirmingRemoval(false);
      setFeedback({
        message: result.data.source === "server"
          ? "Custom credentials removed. New connections will use the shared Sparlby app."
          : "Custom credentials removed. New connections need a shared or custom app.",
      });
    } else {
      setFeedback({ message: "Could not remove the custom app. Try again.", error: true });
    }
    setBusy(false);
  }

  return (
    <div className="grid gap-2.5 border-t border-border pt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={titleId} className="font-semibold">{PROVIDERS[app.provider]}</h3>
        <span className="text-caption text-fg-muted">
          {source === "workspace" ? "Using your workspace app" : source === "server" ? "Using the shared Sparlby app" : "No shared app configured"}
        </span>
      </div>
      <details open={source !== "server"} className="text-sm">
        <summary className="cursor-pointer font-medium text-fg-muted">
          {source === "workspace" ? "Manage your workspace app" : "Use your own app"}
          {source === "server" ? " (optional)" : ""}
        </summary>
        <form method="post" aria-labelledby={titleId} onSubmit={(event) => void save(event)} className="mt-3 grid gap-3">
          <div className="grid gap-1.5">
            <p className="text-caption font-medium">Authorized redirect URLs</p>
            <ul aria-label="Authorized redirect URLs" className="grid gap-1">
              {app.redirect_uris.map((uri) => <li key={uri}><code className="break-all text-caption">{uri}</code></li>)}
            </ul>
          </div>
          <details className="text-fg-muted">
            <summary className="cursor-pointer font-semibold">{isYouTube ? "How to get YouTube credentials" : "How to find these credentials"}</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5">{PROVIDER_HELP[app.provider].steps.map((step) => <li key={step}>{step}</li>)}</ol>
            <a className="underline" href={PROVIDER_HELP[app.provider].url} target="_blank" rel="noreferrer">
              {isYouTube ? "Open Google Cloud Console" : `Open ${PROVIDERS[app.provider]} developer portal`}
            </a>
          </details>
          {archived ? null : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={isMetaApp ? "App ID" : "Client ID"}>
                  <Input name="client_id" required maxLength={512} autoComplete="off" disabled={busy} />
                </Field>
                <Field label={isMetaApp ? "App secret" : "Client secret"}>
                  <Input type="password" name="client_secret" required maxLength={4096} autoComplete="new-password" disabled={busy} />
                </Field>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy}>
                  {source === "workspace" ? "Replace credentials" : "Save credentials"}
                </Button>
                {source === "workspace" && !confirmingRemoval ? (
                  <Button type="button" variant="ghost" onClick={() => setConfirmingRemoval(true)} disabled={busy}>
                    Remove custom credentials
                  </Button>
                ) : null}
              </div>
              {confirmingRemoval ? (
                <Notice tone="warn" title="Remove this workspace app?" actions={
                  <>
                    <Button type="button" variant="danger" onClick={(event) => void remove(event.currentTarget.form)} disabled={busy}>Remove</Button>
                    <Button type="button" variant="ghost" onClick={() => setConfirmingRemoval(false)} disabled={busy}>Cancel</Button>
                  </>
                }>
                  New connections use the shared Sparlby app when available. Existing accounts keep their current app until you reconnect them.
                </Notice>
              ) : null}
            </>
          )}
        </form>
      </details>
      {feedback ? <Notice tone={feedback.error ? "danger" : "info"} role={feedback.error ? "alert" : "status"}>{feedback.message}</Notice> : null}
    </div>
  );
}
