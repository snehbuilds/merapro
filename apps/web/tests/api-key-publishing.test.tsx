// @vitest-environment jsdom
import type { ApiKeyOut } from "@sparlby/sdk";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { ApiKeysPanel } from "@/components/settings/api-keys-panel";

const mocks = vi.hoisted(() => ({ setApiKeyPublishing: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock("@sparlby/sdk", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@sparlby/sdk")>()),
  setApiKeyPublishing: mocks.setApiKeyPublishing,
}));

afterEach(cleanup);

it("asks for confirmation before enabling direct publishing on the selected key", async () => {
  const key: ApiKeyOut = {
    id: "muse",
    name: "Muse.ai",
    key_prefix: "sparlby_sk_test_doc",
    scopes: ["drafts:write", "publishing:write"],
    created_by: "owner",
    created_at: "2026-12-01T00:00:00Z",
    expires_at: null,
    last_used_at: null,
    revoked_at: null,
    mcp_direct_publish: false,
  };
  mocks.setApiKeyPublishing.mockResolvedValue({
    data: { ...key, mcp_direct_publish: true },
    response: new Response(),
  });

  render(<ApiKeysPanel workspaceId="workspace" keys={[key]} tz="UTC" archived={false} />);
  await userEvent.click(screen.getByRole("button", { name: "Enable direct MCP publishing for Muse.ai" }));
  expect(screen.getByText("Enable direct MCP publishing for Muse.ai?")).toBeVisible();
  expect(mocks.setApiKeyPublishing).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Enable" }));
  expect(mocks.setApiKeyPublishing).toHaveBeenCalledWith(expect.objectContaining({
    path: { workspace_id: "workspace", key_id: "muse" },
    body: { mcp_direct_publish: true },
  }));
  await waitFor(() => expect(mocks.refresh).toHaveBeenCalledOnce());
});
