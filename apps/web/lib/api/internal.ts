import { apiBaseUrl } from "@/lib/session/constants";

/**
 * Server-only transport for the small set of backend endpoints that are not
 * represented in the generated SDK. Keeping the path as a closed union avoids
 * turning user input into an internal-API/SSRF target.
 */
type InternalPath = "/webhooks/meta/data-deletion" | "/webhooks/meta/deauthorize" | "/webhooks/meta/data-deletion/status";

export function internalApiFetch(path: InternalPath, init?: RequestInit, query?: URLSearchParams): Promise<Response> {
  const suffix = query?.size ? `?${query}` : "";
  // This is the one reviewed exception to the SDK-only rule: Meta compliance
  // callbacks are deliberately excluded from the authenticated SDK surface.
  // eslint-disable-next-line no-restricted-globals
  return fetch(`${apiBaseUrl()}${path}${suffix}`, init);
}
