# Connect social accounts

Workspace owners and admins can go straight to **Accounts → Connect account**
when the deployment provides a shared Sparlby app for that platform.

To use a custom app, open **Settings → Integrations → Social OAuth apps**.
Expand **Use your own app**, register the displayed callback URLs with the
provider, then save the Client ID and secret. **Remove custom credentials**
returns future connections to the shared app when one is available. Each
connected account keeps its encrypted grant and the app it was authorized with.
Reconnect the account to switch apps.

![Sparlby's optional YouTube OAuth credentials form](../../apps/web/public/docs/social-oauth-settings.png)

## Shared app configuration

Set the pairs you want in the API and publishing worker runtime environments
and redeploy. For a local Compose deployment, put the credentials in `.env`.
Leave a pair unset if workspaces should supply their own app for that platform.
Development sandbox mode uses fake connectors.

Set `MERA_PUBLIC_API_URL` to the public API origin. Copy the exact callback
URLs shown in Settings into your developer app. Paths below are relative to
that origin.

| Platform | Variables | Redirect URI to register |
| --- | --- | --- |
| LinkedIn (profile, Page) | `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | `/api/v1/social-accounts/oauth/linkedin_member/callback` and `…/linkedin_organization/callback` |
| Facebook Page, Instagram | `META_APP_ID`, `META_APP_SECRET` | `…/oauth/facebook/callback`, `…/oauth/instagram/callback` |
| Threads | `THREADS_APP_ID`, `THREADS_APP_SECRET` | `…/oauth/threads/callback` |
| X | `X_CLIENT_ID`, `X_CLIENT_SECRET` | `…/oauth/x/callback` |
| YouTube | `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET` | `…/oauth/youtube/callback` |

## Scopes Mera asks for

- **LinkedIn profile:** `openid profile w_member_social`.
- **LinkedIn Page:** `w_organization_social r_organization_social rw_organization_admin`
  (Community Management API access must be approved for the app). Mera connects the first
  Page the member administers.
- **Facebook Page:** `pages_show_list pages_manage_posts pages_read_engagement`
  `pages_manage_engagement pages_read_user_content read_insights`. The engagement
  permissions enable first comments and Page-comment moderation; `read_insights` enables
  Page and post analytics.
  Mera stores the **Page** token (non-expiring when derived from a long-lived user token).
- **Instagram (Facebook Login):** `instagram_basic instagram_content_publish`
  `instagram_manage_comments instagram_manage_insights` plus Page access. The Instagram
  account must be a business account linked to a Page. Do not mix these with the
  `instagram_business_*` permissions used by Instagram Login.
  Images are fetched by Instagram from a signed URL, so `MERA_API_URL` must be reachable
  from the internet.
- **Threads:** `threads_basic threads_content_publish threads_manage_insights
  threads_manage_replies`. Long-lived tokens last 60 days and are refreshed by the
  accounts sweep.
- **X:** OAuth 2.0 with PKCE, `tweet.read tweet.write users.read media.write
  offline.access`. The posting quota is **shared by every account on the app's tier**.
- **YouTube:** `youtube.readonly` resolves the selected channel and `youtube.upload`
  allows approved video uploads. [YouTube setup](youtube-publishing.md)

## Several Pages under one login

Meta's dialog lets a person pick which Pages to grant. Mera connects the first granted
Page (or the first Page with a linked Instagram account). To connect another Page,
reconnect and grant only that Page in the dialog.

## When an account stops working

The accounts sweep (every five minutes) refreshes tokens at 80% of their lifetime and
checks health every six hours. A revoked or expired grant moves **only that account** to
`needs_reauth`: its posts are held (not failed), a notification and a Telegram alert go
out, and its siblings keep publishing. Reconnect from the account's page; its groups,
history and analytics are kept.

## Meta App Review manual test script

Use an app-role account (administrator, developer, or tester) while the Meta app has
Standard Access. This is sufficient for those eligible people; Sparlby does not bypass
Meta permission checks or make production accounts eligible before approval.

1. In **Connected Accounts**, add the Meta App ID and secret, connect a test Facebook
   Page, and select every requested permission in Facebook Login. Confirm the account
   detail page lists the granted scopes. Publish a text, image, carousel, and Reel to
   verify existing publishing remains intact.
2. Add a first comment to a Facebook draft, approve and publish it. Confirm the Page has
   exactly one first comment. In Analytics, confirm Page followers and post impressions,
   reach, clicks, reactions, comments, and shares can be refreshed. This demonstrates
   `pages_manage_engagement`, `pages_read_user_content`, and `read_insights`.
3. Connect an Instagram professional account linked to that Page. Publish an image,
   carousel, and Reel. Add more comments than one Graph response page, then open Inbox
   and confirm comments from every page appear. Reply to a comment and confirm the reply
   on Instagram. This demonstrates `instagram_manage_comments`.
4. Refresh Analytics for the Instagram account and one media item; confirm followers and
   media insights appear. This demonstrates `instagram_manage_insights`.
5. In Meta's permission selector, remove one required permission, then run **Check now**.
   Sparlby must show a warning and **Reconnect to grant permissions**. Reconnect, grant
   the missing permission, and verify the warning clears. Capture this flow for review.

For each recording, show the Sparlby URL, the Meta consent screen, the resulting Page or
professional Instagram account, and only test content. Never record or paste an access
token, app secret, authorization code, or `debug_token` response.
