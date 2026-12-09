# YouTube publishing

Sparlby uploads one MP4 or MOV (up to 200 MB in Sparlby) to one connected
YouTube channel per variant. Use the post caption for the description, then set
the title, visibility, audience and altered/synthetic-content disclosure. Private is
the default in the editor. The approval covers those details and the video. Uploads
use the same approved publish-now or schedule flow as other channels. YouTube
determines whether eligible square/vertical uploads are Shorts; there is no separate
Shorts API endpoint.

## Configure a staging environment first

1. Enable YouTube Data API v3 in a Google Cloud project. Set up the OAuth consent
   screen and create a **Web application** OAuth client for YouTube publishing.
   Keep these credentials separate from the Google sign-in client.
2. In Sparlby, open **Settings → Integrations → Social OAuth apps → YouTube**.
   Copy the callback URL into the client's **Authorized redirect URIs** in Google
   Cloud. Use a separate staging OAuth client and add a controlled test channel
   owner if the Google app is in Testing.
3. Apply the database migration and save the Google Client ID and Client secret
   in YouTube's settings in Sparlby. The settings include the Google Cloud setup
   steps. For a deployment-wide default, set `YOUTUBE_CLIENT_ID` and
   `YOUTUBE_CLIENT_SECRET` in the backend and publishing worker environments.
   The two scopes are `youtube.upload` and `youtube.readonly`.
4. On Sparlby, go to **Accounts → Connect → YouTube**, select the intended channel
   in Google's consent flow, then confirm the connected channel name in Sparlby.
5. Create a YouTube variant, enter the video details, save, attach the video, and
   request approval. Smoke-test one **Private** clip, both the approval preview
   and returned watch link. Verify processing and visibility in YouTube Studio
   before expanding access. Complete any applicable Google OAuth consent
   verification before making the integration available to customers.

## Deploy on Coolify

Leave the API resource's **Pre-deployment Command** blank when using
`docker-compose.api.yml` or `docker-compose.backend.yml`. Coolify runs that hook
inside the outgoing container. The Compose `migrate` service runs Alembic from
the incoming release and must exit successfully before the new API starts.

If the hook fails with `Can't locate revision identified by '0041'`, clear the
hook and redeploy the release that contains `0041`. A standalone Dockerfile API
resource needs a separate one-off migration run from the same release's `migrate`
target, with the API's database network and migration environment.

Confirm the API's `/readyz` reports revision `0041` for this release and that its
OpenAPI schema lists `youtube` in the `Platform` enum. Deploy the matching web
and worker builds, then verify **Accounts → Connect account → YouTube**.

A successful upload is acceptance by YouTube, not a confirmation of transcoding,
copyright checks, or public availability. If an existing resumable session is
gone, Sparlby stops automatic attempts: check YouTube Studio before creating another
draft, so a lost response cannot cause a duplicate. Reconnecting a grant does not
change the destination channel. API quotas are shared by the Google project.
No thumbnails, platform editing/deletion, comment moderation, analytics or YouTube
native scheduling are added by this release. Scheduling is managed by Sparlby.
YouTube variants require a person's approval.

References: [YouTube uploads](https://developers.google.com/youtube/data/reference/rest/v3/videos/insert),
[resumable upload protocol](https://developers.google.com/youtube/data/guides/using_resumable_upload_protocol),
[quota and audits](https://developers.google.com/youtube/data/guides/quota_and_compliance_audits),
[Shorts eligibility](https://support.google.com/youtube/answer/15424877).
