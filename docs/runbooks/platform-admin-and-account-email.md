# Platform admin and account email

## Separate the inboxes from the app sender

Keep the existing Zoho inboxes and MX records. Use Brevo SMTP for verification
and password reset. Confirm the sending domain with Brevo first (include its
verification/DKIM records and retain a single DMARC policy). Create the
authenticated sender "Sparlby <no-reply@sparlby.com>". An authenticated sending
domain does not require a separate Zoho inbox for that address. Use
support@sparlby.com as the contact listed on account emails. Keep link tracking
off for verification and password recovery.

Put these in the backend environment/secret store. Do not give the SMTP key to
a frontend build, paste it into a chat, or commit it:

| Setting | Value |
| --- | --- |
| SMTP_HOST | smtp-relay.brevo.com |
| SMTP_PORT | 587 |
| SMTP_SECURITY | starttls |
| SMTP_USERNAME | Brevo SMTP login |
| SMTP_PASSWORD | A dedicated Brevo SMTP key, not an API key |
| SMTP_FROM | Sparlby <no-reply@sparlby.com> |
| SPARLBY_PUBLIC_URL | The public HTTPS web origin (not a preview or API host) |

[Brevo SMTP setup](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP)
· [Build a sender](https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email)

## Enable an operator

Set PLATFORM_ADMIN_USER_IDS to a JSON array of existing, verified, dedicated
operator UUIDs. Empty is the default and disables the console's API access.
Enable TOTP on the operator before use. Do not use a workspace role to assign
platform admin. Document who can change the deployment allowlist and retain
an independent recovery operator for the service.

Open /platform-admin, sign in and use a fresh authenticator code to unlock
the numeric view for five minutes. Look up one user by exact email or UUID.
The response does not return the email. A fresh authenticator code and reason
are required to block, unblock, or request a reset. Other platform admin
identities are protected. No operator can set a user password or read a
reset token through the console.

The platform workspace total is the count of active, non-archived workspaces.
Per-user workspace count is membership in those workspaces. Connected accounts
count active links, attributed to the user who connected them. Post-set counts
are non-archived Sparlby drafts/sets attributed to their creator; published counts
are destination publishes of Sparlby posts, excluding imported platform
history. Totals refresh in the background; old or absent snapshots do not
silently report zero. No post text, media, social handles, workspace names,
tokens, or account exports appear in the admin console.

Blocking ends human sessions and revokes pre-existing user API/MCP credentials.
Unblocking permits a new sign-in but does not reactivate previous credentials.
Blocking a person is not a workspace-wide publishing kill switch; it does not
cancel existing workspace automation or another person's scheduled posts.

## Release checks

- Apply the migration to a disposable or staging PostgreSQL database first.
- Verify normal users, workspace admins, and API/MCP keys cannot access the
  console; check expired and wrong-user admin grants and audit each mutation.
- Check cross-tenant isolation, platform totals, exact lookup, session
  revocation, and blocked-user denial including new OAuth sign-in.
- Send test verification/reset messages to controlled test inboxes only once
  the sender is configured and a test recipient is authorized. Verify actual
  delivery, the production link origin, expiry, one-time use, old session
  rejection, and MFA retention. OAuth-only accounts continue with their provider.
- Verify that the broader backend Docker CI baseline is green before enabling
  in production (draft PR #3 tracks existing failures).
