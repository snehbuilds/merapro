import { NextRequest, NextResponse } from "next/server";
import { gateRequest } from "@/lib/session/gate";
import { contentSecurityPolicy } from "@/lib/security/headers";

/*
 * Next 16 "proxy" (formerly middleware). It runs for document routes to
 * attach the per-request CSP nonce, but only workspace/onboarding routes are
 * sent through the session gate. Public/legal/auth/OAuth routes must never be
 * gated here: doing so would turn /login into a redirect loop.
 */
export function isProtectedRoute(pathname: string): boolean {
  return pathname.startsWith("/w/") || pathname === "/welcome" || pathname.startsWith("/invite/")
    || pathname === "/platform-admin" || pathname.startsWith("/platform-admin/");
}

export async function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy(nonce, {
    allowBlobMedia: ["/tools/gemini-watermark-remover", "/tools/kinetic-captions"].includes(request.nextUrl.pathname),
  });
  const requestHeaders = new Headers(request.headers);
  // Next reads this request header in RootLayout and applies the nonce to the
  // inline theme bootstrap script. The CSP itself is sent only as a response
  // header, never trusted from the client.
  requestHeaders.set("x-nonce", nonce);
  const requestWithNonce = new NextRequest(request, { headers: requestHeaders });
  const response = isProtectedRoute(request.nextUrl.pathname)
    ? await gateRequest(requestWithNonce)
    : NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "purpose", value: "prefetch" },
        { type: "header", key: "next-router-prefetch" },
      ],
    },
  ],
};
