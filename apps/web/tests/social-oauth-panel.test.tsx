// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { SocialOAuthPanel } from "@/components/settings/social-oauth-panel";

const sdk = vi.hoisted(() => ({ listOauthApps: vi.fn(), saveOauthApp: vi.fn() }));
vi.mock("@sparlby/sdk", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@sparlby/sdk")>()),
  ...sdk,
}));

afterEach(cleanup);

it("shows the YouTube setup guide and saves credentials for this workspace", async () => {
  const redirect = "https://api.example.test/api/v1/social-accounts/oauth/youtube/callback";
  sdk.listOauthApps.mockResolvedValue({
    data: { data: [{ provider: "youtube", source: "missing", redirect_uris: [redirect] }] },
    response: new Response(),
  });
  sdk.saveOauthApp.mockResolvedValue({ response: new Response(null, { status: 204 }) });

  render(<SocialOAuthPanel workspaceId="ws-1" archived={false} />);
  const form = within(await screen.findByRole("form", { name: "YouTube" }));
  expect(form.getByText(redirect)).toBeVisible();
  await userEvent.click(form.getByText("How to get YouTube credentials"));
  expect(form.getByText(/enable YouTube Data API v3/)).toBeVisible();
  expect(form.getByText(/Authorized redirect URIs/)).toBeVisible();

  await userEvent.type(form.getByLabelText("Client ID"), "client-id");
  const secret = form.getByLabelText("Client secret");
  await userEvent.type(secret, "example-secret");
  await userEvent.click(form.getByRole("button", { name: "Save credentials" }));
  expect(await form.findByRole("status")).toHaveTextContent("Saved.");
  expect(sdk.saveOauthApp).toHaveBeenCalledWith(expect.objectContaining({
    path: { workspace_id: "ws-1", provider: "youtube" },
    body: { client_id: "client-id", client_secret: "example-secret" },
  }));
  expect(secret).toHaveValue("");
});
