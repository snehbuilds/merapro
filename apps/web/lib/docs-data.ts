export interface DocSection {
  id: string;
  title: string;
  body: string[];
  callout?: { tone: "info" | "warn"; title: string; text: string };
  code?: { lang: string; filename?: string; content: string };
  endpoints?: { method: "GET" | "POST" | "PATCH" | "DELETE"; path: string; summary: string }[];
  table?: { headers: string[]; rows: string[][] };
  steps?: string[];
  links?: { label: string; href: string }[];
  figure?: { src: string; alt: string; caption: string; width: number; height: number };
}

export interface DocPage {
  slug: string;
  group: "Platform" | "API Reference" | "MCP & AI Agents" | "SDK";
  title: string;
  description: string;
  sections: DocSection[];
}

export const DOC_GROUPS: DocPage["group"][] = [
  "Platform",
  "API Reference",
  "MCP & AI Agents",
  "SDK",
];

export const DOC_PAGES: DocPage[] = [
  {
    slug: "overview",
    group: "Platform",
    title: "Introduction to Sparlby",
    description:
      "Small spark. Big reach. Sparlby researches industry feeds, authors distinct platform-native posts for every account, and publishes only after explicit human sign-off.",
    sections: [
      {
        id: "what-is-sparlby",
        title: "What is Sparlby?",
        body: [
          "Sparlby is a self-hosted, multi-agent social publishing platform designed for teams and creators managing multiple brands, voices, and social accounts.",
          "Instead of cross-posting identical copy across networks, Sparlby takes a single researched brief and authors bespoke, platform-native post sets for LinkedIn, X, Threads, Bluesky, Instagram, Facebook, and Mastodon.",
        ],
        callout: {
          tone: "info",
          title: "Human-in-the-loop by default",
          text: "No LLM in Sparlby holds publishing credentials. Every post requires a version-bound, cryptographically signed human approval before the deterministic publisher can dispatch it.",
        },
      },
      {
        id: "core-principles",
        title: "Core principles",
        body: [
          "Every layer of Sparlby enforces strict separation between content generation, human governance, and platform execution:",
        ],
        table: {
          headers: ["Principle", "How it works"],
          rows: [
            ["Human-approved publishing", "Posts remain in draft/pending_approval until an explicit Approve decision is recorded. Expired approvals never auto-publish."],
            ["Version-bound signatures", "Approval tokens hash the exact post body, media attachments, and target account. Editing a single character invalidates the token."],
            ["Self-hosted control", "PostgreSQL Row-Level Security isolates workspaces at the database layer. Runs on your own infrastructure under your own keys."],
            ["Official APIs only", "All publishing runs through official platform OAuth adapters with a deterministic, zero-LLM publisher."],
          ],
        },
      },
    ],
  },
  {
    slug: "quickstart",
    group: "Platform",
    title: "Quickstart",
    description: "Go from a fresh workspace to your first human-approved, multi-account post set in under five minutes.",
    sections: [
      {
        id: "create-workspace",
        title: "1. Create a workspace",
        body: [
          "Sign in or register at /register and create your workspace. Set your workspace timezone in Settings so schedules, quiet hours, and staggered publish offsets align with your audience.",
        ],
      },
      {
        id: "connect-social-accounts",
        title: "2. Connect social apps & accounts",
        body: [
          "Open Accounts → Connect account to use Sparlby's shared OAuth app where available. You can optionally supply a workspace app under Settings → Integrations → Social OAuth apps.",
          "After connecting individual social profiles, organize them into Account Groups for staggered publishing.",
        ],
        links: [{ label: "Social OAuth setup guide", href: "/docs/social-oauth" }],
      },
      {
        id: "pair-approval-channel",
        title: "3. Pair Telegram or WhatsApp",
        body: [
          "Open Channels to link a Telegram Bot (via BotFather) or WhatsApp Cloud API number. Once paired, Sparlby sends one-tap Approve / Reject cards directly to your phone whenever a post set is ready for review.",
        ],
      },
      {
        id: "create-and-approve",
        title: "4. Draft, approve, and fly",
        body: [
          "Open the Composer (or let the Research & Writer agents draft from your Discovery feeds), review each account's variant, and request approval. Once approved, the Scheduler staggers delivery across your accounts.",
        ],
      },
    ],
  },
  {
    slug: "social-oauth",
    group: "Platform",
    title: "Set up social OAuth apps",
    description: "Connect with Sparlby’s shared developer apps, or register your own app for a workspace.",
    sections: [
      {
        id: "shared-apps",
        title: "Connect with a shared Sparlby app",
        body: [
          "When Sparlby provides a shared app for a platform, workspace owners and admins can go straight to Accounts → Connect account. Choose the platform, sign in with the account that manages the Page or channel, and grant the permissions you need.",
          "Settings → Integrations → Social OAuth apps shows which app will be used for new connections and reconnections. A workspace app takes priority when you save one. Each connected account keeps its original grant until you reconnect it.",
        ],
        table: {
          headers: ["Status", "What to do"],
          rows: [
            ["Using the shared Sparlby app", "Connect from Accounts. You can leave the optional credentials form blank."],
            ["Using your workspace app", "Sparlby will use your saved app on the next connection or reconnection."],
            ["No shared app configured", "A workspace owner or admin can add a custom app for this platform."],
          ],
        },
      },
      {
        id: "workspace-app",
        title: "Use your own developer app",
        body: ["You need a workspace owner or admin account and access to the platform’s developer console."],
        steps: [
          "Open Settings → Integrations → Social OAuth apps. Find the platform and expand Use your own app.",
          "Copy the authorized redirect URLs shown by Sparlby. Add each URL for the account types you plan to connect in your provider’s developer console. Keep the scheme, hostname, path, and trailing slash exactly as shown.",
          "Configure the platform products and permissions described below. Copy the OAuth Client ID and Client secret, or the App ID and App secret for Meta and Threads.",
          "Paste the two values into Sparlby and choose Save credentials. Sparlby encrypts the credentials for this workspace and clears the fields after saving.",
          "Open Accounts → Connect account and authorize the profile, Page, or channel you intend to use. Confirm the account name on the Accounts page. Use Reconnect if an existing account should switch to the new app.",
        ],
        figure: {
          src: "/docs/social-oauth-settings.png",
          alt: "Sparlby shows a shared app for YouTube and an optional form with the callback URL, Client ID, and Client secret fields.",
          caption: "Use your own app expands the optional fields. This example shows YouTube with a shared app already available.",
          width: 980,
          height: 572,
        },
      },
      {
        id: "youtube",
        title: "YouTube",
        body: [],
        steps: [
          "Create or select a Google Cloud project and enable YouTube Data API v3 in APIs & Services → Library.",
          "Configure Branding and Audience in Google Auth Platform. For an external app in Testing, add the Google account that manages the channel as a test user.",
          "In Data Access, add youtube.readonly and youtube.upload. In Clients, create a Web application OAuth client and add the YouTube callback from Sparlby under Authorized redirect URIs.",
          "Save the Client ID and Client secret from that client in Sparlby. When connecting the channel, select the intended channel and grant both permissions.",
        ],
        links: [
          { label: "Open Google Auth Platform", href: "https://console.cloud.google.com/auth/clients" },
          { label: "YouTube OAuth authorization guide", href: "https://developers.google.com/youtube/data/guides/authentication" },
        ],
      },
      {
        id: "linkedin",
        title: "LinkedIn profiles and Pages",
        body: [
          "Create an app in LinkedIn Developers and associate it with a LinkedIn Page you manage. In Products, request Sign In with LinkedIn using OpenID Connect and Share on LinkedIn for profile publishing. Request Community Management API access for Page publishing.",
          "In the Auth tab, register the Sparlby URL for LinkedIn profiles, Pages, or both. Copy the Client ID and Client Secret into the LinkedIn form. Connect through an account with the required Page permissions if you publish as a Page.",
        ],
        links: [{ label: "Open LinkedIn Developers", href: "https://www.linkedin.com/developers/apps" }],
      },
      {
        id: "meta",
        title: "Facebook Pages and Instagram",
        body: [
          "Create a Meta app that supports Facebook Login and the relevant Pages and Instagram professional account APIs. For Instagram, link the professional account to a Facebook Page you manage. Sparlby connects Instagram through Facebook Login.",
          "In Facebook Login’s Valid OAuth Redirect URIs, add the Facebook callback, the Instagram callback, or both. Copy the App ID and App secret from the Meta app settings into the Facebook and Instagram form.",
          "Test with an account that has a role on the developer app and access to the Page. Complete Meta App Review for the requested permissions before people outside your app roles connect, where Meta requires it.",
        ],
        links: [{ label: "Open Meta for Developers", href: "https://developers.facebook.com/apps/" }],
      },
      {
        id: "threads",
        title: "Threads",
        body: [
          "In Meta for Developers, create an app with the Threads use case. Add the Sparlby Threads callback to the use case’s authorized callback URLs.",
          "Copy the Threads App ID and Threads App Secret from that use case into Sparlby. Connect with an eligible Threads profile. Add a tester or complete app review as required by Meta.",
        ],
        links: [{ label: "Open the Threads API documentation", href: "https://developers.facebook.com/docs/threads/" }],
      },
      {
        id: "x",
        title: "X",
        body: [
          "Create an app in the X Developer Console with API access for publishing. In User authentication settings, enable OAuth 2.0 and read/write access. Choose the confidential web app option and register the callback shown by Sparlby.",
          "Copy the OAuth 2.0 Client ID and Client Secret into the X form, then connect the X profile. Your app’s access tier and quotas apply to the accounts using it.",
        ],
        links: [{ label: "Open X Developer Console", href: "https://developer.x.com/en/portal/dashboard" }],
      },
      {
        id: "self-hosting",
        title: "Configure shared apps for a deployment",
        body: [
          "If you operate Sparlby, set the pairs below in the API and publishing worker runtime environments and redeploy both services. Set MERA_PUBLIC_API_URL to your public API origin and register the callback URLs shown in Settings with the matching developer app. Keep credentials in your server secret store.",
          "A provider can be left unconfigured. Workspaces can add their own app for that provider, and the other platforms remain available independently.",
        ],
        table: {
          headers: ["Platform", "ID variable", "Secret variable"],
          rows: [
            ["LinkedIn", "LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET"],
            ["Facebook and Instagram", "META_APP_ID", "META_APP_SECRET"],
            ["Threads", "THREADS_APP_ID", "THREADS_APP_SECRET"],
            ["X", "X_CLIENT_ID", "X_CLIENT_SECRET"],
            ["YouTube", "YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET"],
          ],
        },
      },
      {
        id: "switching-apps",
        title: "Switch apps or troubleshoot",
        body: [
          "To return to the shared app, open Manage your workspace app and choose Remove custom credentials. New connections use the shared app when available. Reconnect any existing accounts you want to move to it.",
          "If the provider reports a redirect mismatch, copy the full URL from Sparlby again and check the OAuth client you edited. If sign-in is denied, check the provider’s app mode, tester list, account roles, and requested permissions.",
          "Bluesky uses an app password and Mastodon registers an app with your server when you connect. Configure both directly from Accounts.",
        ],
      },
    ],
  },
  {
    slug: "architecture",
    group: "Platform",
    title: "11-Agent Architecture",
    description: "Typed agents with declared capability boundaries and durable job handoffs.",
    sections: [
      {
        id: "agent-pipeline",
        title: "Agent roles & boundaries",
        body: [
          "Sparlby separates creative drafting from deterministic execution. Language models assist with research, writing, compliance review, and analytics — they never touch publishing tokens.",
        ],
        table: {
          headers: ["Agent", "Stage", "Uses LLM", "Responsibility"],
          rows: [
            ["Research", "Discover", "Yes", "Monitors feeds, verifies sources, and produces a cited brief."],
            ["Writer", "Create", "Yes", "Authors distinct, platform-native variants per target account."],
            ["Hashtag", "Create", "Yes", "Suggests platform-appropriate tags without altering post body."],
            ["Media", "Create", "Yes", "Prepares and sizes media assets for each destination."],
            ["Editor & Compliance", "Review", "Yes", "Checks tone, grounding against the brief, and workspace policy."],
            ["Approval Bot", "Approve", "No", "Sends Telegram/WhatsApp cards and records version-bound tokens."],
            ["Scheduler", "Distribute", "No", "Staggers approved posts across accounts with adaptive jitter."],
            ["Publisher", "Distribute", "No", "Verifies the approval token and calls official platform adapters."],
            ["Engagement", "Learn", "Yes", "Monitors comments on published posts and triages replies."],
            ["Analytics & Feedback", "Learn", "Yes", "Turns post performance into grounded recommendations."],
            ["Orchestration", "Coordinate", "No", "Routes typed, durable job handoffs between stages."],
          ],
        },
      },
      {
        id: "kill-switch",
        title: "Three-tier kill switch",
        body: [
          "You can halt publishing immediately at three scopes: a single social account, an account group, or the entire workspace. Queued jobs stop immediately and nothing drains through.",
        ],
      },
    ],
  },
  {
    slug: "channels",
    group: "Platform",
    title: "Approval Channels",
    description: "Configure Telegram and WhatsApp for one-tap mobile approvals.",
    sections: [
      {
        id: "telegram",
        title: "Telegram Bot setup",
        body: [
          "Create a bot with @BotFather on Telegram and copy the HTTP API token. Paste it in Channels → Telegram Bot Token and save. Sparlby validates the token, encrypts it at rest, and registers the webhook automatically.",
        ],
      },
      {
        id: "whatsapp",
        title: "WhatsApp Cloud API",
        body: [
          "Pair your workspace with Sparlby's WhatsApp channel to receive interactive approval cards. Within 24 hours of your last message to Sparlby, full interactive cards arrive; outside the 24-hour window, Sparlby sends a template prompt to reopen the session.",
        ],
      },
    ],
  },
  {
    slug: "api",
    group: "API Reference",
    title: "REST API Overview",
    description: "Programmatic access to workspaces, post sets, approvals, scheduling, media, and analytics under /api/v1.",
    sections: [
      {
        id: "authentication",
        title: "Authentication & Headers",
        body: [
          "All API routes live under /api/v1. Authenticate with either a workspace API key or a user Bearer JWT in the Authorization header.",
          "Browser clients proxy through /api/mera/<path> with httpOnly session cookies and must include the CSRF header X-Mera-Client: web on state-changing requests.",
        ],
        code: {
          lang: "bash",
          filename: "curl-example.sh",
          content: `curl -X GET "https://sparlby.com/api/v1/workspaces" \\
  -H "Authorization: Bearer $SPARLBY_API_KEY" \\
  -H "Accept: application/json"`,
        },
      },
      {
        id: "core-endpoints",
        title: "Core endpoints",
        body: [
          "Below are the primary resource endpoints exposed by the Sparlby API v1:",
        ],
        endpoints: [
          { method: "GET", path: "/api/v1/workspaces", summary: "List workspaces accessible to the caller" },
          { method: "GET", path: "/api/v1/workspaces/{ws}/accounts", summary: "List connected social accounts and health status" },
          { method: "GET", path: "/api/v1/workspaces/{ws}/posts", summary: "List post sets and account variants" },
          { method: "POST", path: "/api/v1/workspaces/{ws}/posts", summary: "Create a new post set with per-account variants" },
          { method: "POST", path: "/api/v1/workspaces/{ws}/posts/{id}/request-approval", summary: "Dispatch approval cards to paired channels" },
          { method: "POST", path: "/api/v1/workspaces/{ws}/approvals/{id}/decide", summary: "Record an explicit approve or reject decision" },
          { method: "POST", path: "/api/v1/workspaces/{ws}/publishing/schedule", summary: "Schedule an approved variant with staggered jitter" },
          { method: "GET", path: "/api/v1/workspaces/{ws}/analytics/overview", summary: "Fetch workspace-wide impressions and engagement" },
          { method: "GET", path: "/api/v1/workspaces/{ws}/mcp/servers", summary: "List connected external MCP servers" },
        ],
      },
      {
        id: "webhooks",
        title: "Signed webhooks",
        body: [
          "Sparlby signs every outbound webhook event using HMAC-SHA256 in the Mera-Signature header (t=<timestamp>,v1=<hex_digest>) so you can verify payload authenticity before processing.",
        ],
      },
    ],
  },
  {
    slug: "errors",
    group: "API Reference",
    title: "Error Reference",
    description: "Every non-2xx API response returns a single, predictable JSON error envelope with stable machine-readable codes.",
    sections: [
      {
        id: "error-envelope",
        title: "The error envelope",
        body: [
          "Every error response from /api/v1 follows the same schema. Clients should branch on error.code rather than parsing human-readable error.message strings.",
        ],
        code: {
          lang: "json",
          filename: "error-envelope.json",
          content: `{
  "error": {
    "code": "approval_content_mismatch",
    "message": "The post content changed after approval was signed.",
    "detail": null,
    "field_errors": [],
    "request_id": "req_01J...",
    "docs_url": "https://sparlby.com/docs/errors/approval_content_mismatch"
  }
}`,
        },
      },
      {
        id: "common-codes",
        title: "Common error codes",
        body: [
          "Standard error codes returned across authentication, validation, approval verification, and publishing:",
        ],
        table: {
          headers: ["Code", "HTTP", "Meaning"],
          rows: [
            ["invalid_credentials", "401", "Email/password or API key is invalid."],
            ["second_factor_required", "403", "Action requires step-up MFA verification."],
            ["forbidden", "403", "Caller lacks the required workspace role."],
            ["not_found", "404", "Requested resource does not exist in this workspace."],
            ["approval_content_mismatch", "409", "Variant content was modified after the approval token was issued."],
            ["kill_switch_active", "409", "Publishing is paused by a workspace, group, or account kill switch."],
            ["password_breached", "422", "Chosen password appears in known breach corpora."],
            ["validation_error", "422", "One or more request fields failed schema validation (see field_errors)."],
            ["rate_limited", "429", "Too many requests; inspect the Retry-After header."],
          ],
        },
      },
    ],
  },
  {
    slug: "mcp",
    group: "MCP & AI Agents",
    title: "MCP Server & Tools",
    description: "Connect Claude, Cursor, or any Model Context Protocol client to Sparlby with scoped OAuth and human confirmations.",
    sections: [
      {
        id: "connecting-mcp",
        title: "Connecting an MCP client",
        body: [
          "Sparlby exposes a native Model Context Protocol (MCP) server over Streamable HTTP. Create a client credential in Workspace → MCP, or connect via OAuth 2.1 + PKCE.",
          "Write actions (like scheduling or deleting) can require explicit in-app confirmation so an assistant never mutates live schedules silently.",
        ],
        code: {
          lang: "json",
          filename: "mcp-config.json",
          content: `{
  "mcpServers": {
    "sparlby": {
      "url": "https://sparlby.com/mcp",
      "headers": {
        "Authorization": "Bearer $SPARLBY_MCP_TOKEN"
      }
    }
  }
}`,
        },
      },
      {
        id: "tool-catalog",
        title: "Available MCP tools (26)",
        body: [
          "Sparlby exposes 14 read tools and 12 write/action tools scoped to your workspace:",
        ],
        table: {
          headers: ["Category", "Tools"],
          rows: [
            ["Discovery & Workspaces", "list_workspaces, list_accounts, list_groups, list_agent_runs"],
            ["Post Sets & Drafting", "list_post_sets, get_post_set, create_post, update_post, add_first_comment"],
            ["Approvals & Safety", "list_pending_approvals, request_approval, stop_automation"],
            ["Scheduling & Status", "get_calendar, schedule_post, reschedule_post, cancel_post, get_post_status"],
            ["Media Library", "upload_media, list_media, get_media, delete_media"],
            ["Inbox & Analytics", "list_inbox, draft_reply, delete_comment, analytics_overview"],
            ["MCP Registry", "list_mcp_servers, propose_mcp_server"],
          ],
        },
      },
    ],
  },
  {
    slug: "llms",
    group: "MCP & AI Agents",
    title: "llms.txt & AI Discovery",
    description: "Machine-readable documentation index for coding agents and LLM assistants.",
    sections: [
      {
        id: "llms-txt-endpoints",
        title: "Available endpoints",
        body: [
          "Sparlby serves a structured Markdown index following the llms.txt specification at both /llms.txt and /llm.txt. Point your AI coding assistant or agent at either URL to give it full context on Sparlby's API, MCP tools, and TypeScript SDK.",
        ],
        code: {
          lang: "bash",
          content: `curl https://sparlby.com/llms.txt
# or
curl https://sparlby.com/llm.txt`,
        },
      },
    ],
  },
  {
    slug: "sdk",
    group: "SDK",
    title: "TypeScript SDK (@sparlby/sdk)",
    description: "Fully typed OpenAPI client for browser BFF calls and server-to-server integrations.",
    sections: [
      {
        id: "sdk-setup",
        title: "Creating a client",
        body: [
          "The @sparlby/sdk package exports every generated API operation alongside createSparlbyClient(). Pass baseUrl: \"/api/mera\" with X-Mera-Client: \"web\" in the browser, or point directly to your API origin with an accessToken on the server.",
          "Backward compatibility: existing integrations importing from @sparlby/sdk or calling createSparlbyClient() continue to work without changes — @sparlby/sdk re-exports everything from @sparlby/sdk.",
        ],
        code: {
          lang: "typescript",
          filename: "client.ts",
          content: `import {
  createSparlbyClient,
  listWorkspaces,
  listPostSets,
  type SparlbyErrorEnvelope,
} from "@sparlby/sdk";

const api = createSparlbyClient({
  baseUrl: process.env.SPARLBY_API_URL ?? "https://sparlby.com/api/v1",
  accessToken: () => process.env.SPARLBY_API_KEY,
});

const { data, error } = await listWorkspaces({ client: api });
if (error) {
  const err = error as SparlbyErrorEnvelope;
  console.error(err.error.code, err.error.message);
}`,
        },
      },
      {
        id: "sdk-browser-bff",
        title: "Browser BFF usage",
        body: [
          "Inside the Sparlby web app, requests go through the Next.js BFF proxy (/api/mera) which attaches httpOnly session cookies automatically and forwards X-Mera-Client: web.",
        ],
        code: {
          lang: "typescript",
          content: `const bff = createSparlbyClient({
  baseUrl: "/api/mera",
  headers: { "X-Mera-Client": "web" },
});`,
        },
      },
    ],
  },
];

export function getDocPage(slug: string): DocPage | undefined {
  return DOC_PAGES.find((p) => p.slug === slug);
}

export function getAdjacentDocPages(slug: string): { prev?: DocPage; next?: DocPage } {
  const idx = DOC_PAGES.findIndex((p) => p.slug === slug);
  if (idx === -1) return {};
  return {
    prev: idx > 0 ? DOC_PAGES[idx - 1] : undefined,
    next: idx < DOC_PAGES.length - 1 ? DOC_PAGES[idx + 1] : undefined,
  };
}
