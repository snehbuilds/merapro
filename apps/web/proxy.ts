import { NextRequest } from "next/server";
import { gateRequest } from "@/lib/session/gate";
import { contentSecurityPolicy } from "@/lib/security/headers";

/*
 * Next 16 "proxy" (formerly middleware). Gates the signed-in pages; the logic
 * is lib/session/gate.ts. The API routes do their own checks.
 */
export async function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy(nonce);
  const requestHeaders = new Headers(request.headers);
  // Next reads this request header in RootLayout and applies the nonce to the
  // inline theme bootstrap script. The CSP itself is sent only as a response
  // header, never trusted from the client.
  requestHeaders.set("x-nonce", nonce);
  const response = await gateRequest(new NextRequest(request, { headers: requestHeaders }));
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
