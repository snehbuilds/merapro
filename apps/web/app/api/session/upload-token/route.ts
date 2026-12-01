import { NextResponse, type NextRequest } from "next/server";
import { trustedHeaders } from "@/lib/session/client-ip";
import { apiBaseUrl } from "@/lib/session/constants";
import { applyCookieWrites, readSessionTokens, sessionCookieWrites } from "@/lib/session/cookies";
import { csrfRejection } from "@/lib/session/csrf";
import { refreshSession } from "@/lib/session/refresh";

/**
 * Returns the direct API base URL and short-lived access token so the browser
 * can upload large media (>4.5 MB, up to 200 MB) directly to the API server,
 * bypassing Vercel's 4.5 MB serverless request-body limit.
 */
export async function POST(request: NextRequest): Promise<Response> {
  const rejected = csrfRejection(request);
  if (rejected) return rejected;

  const { accessToken, refreshToken } = readSessionTokens(request.cookies);
  const publicApiUrl = (
    process.env.SPARLBY_PUBLIC_API_URL ??
    process.env.MERA_PUBLIC_API_URL ??
    apiBaseUrl()
  ).replace(/\/+$/, "");

  if (accessToken) {
    return NextResponse.json(
      { apiBaseUrl: publicApiUrl, accessToken },
      { headers: { "cache-control": "no-store" } },
    );
  }

  if (!refreshToken) {
    return NextResponse.json(
      { error: { code: "invalid_token", message: "You're signed out. Sign in again to continue.", field_errors: [] } },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }

  const upstreamHeaders = trustedHeaders(
    request.headers,
    process.env.SPARLBY_WEB_PROXY_SECRET || process.env.MERA_WEB_PROXY_SECRET || undefined,
  );
  const outcome = await refreshSession(refreshToken, { apiBaseUrl: apiBaseUrl(), upstreamHeaders });
  if (outcome.kind !== "ok") {
    return NextResponse.json(
      { error: { code: "invalid_token", message: "You're signed out. Sign in again to continue.", field_errors: [] } },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }

  const res = NextResponse.json(
    { apiBaseUrl: publicApiUrl, accessToken: outcome.pair.access_token },
    { headers: { "cache-control": "no-store" } },
  );
  applyCookieWrites(res.cookies, sessionCookieWrites(outcome.pair));
  return res;
}
