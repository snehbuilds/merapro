/**
 * Response headers that do not need per-request state.  The CSP is generated
 * in proxy.ts because its nonce must be unique for every HTML response.
 */
export const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
] as const;

export function contentSecurityPolicy(nonce: string, { allowBlobMedia = false } = {}): string {
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    // The application deliberately uses React style attributes in its UI.
    // Keep this until those can be moved to stylesheets; scripts remain nonce-gated.
    "style-src 'self' 'unsafe-inline'",
    // Allow https: images for external social media avatars (Facebook, Instagram, LinkedIn, etc.)
    "img-src 'self' data: blob: https:",
    ...(allowBlobMedia ? ["media-src 'self' blob:"] : []),
    "font-src 'self' data:",
    "connect-src 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}
