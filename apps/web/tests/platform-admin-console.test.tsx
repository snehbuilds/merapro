// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PlatformAdminConsole } from "@/components/platform-admin/platform-admin-console";

const { unlock, lookup, block } = vi.hoisted(() => ({
  unlock: vi.fn(),
  lookup: vi.fn(),
  block: vi.fn(),
}));

vi.mock("@sparlby/sdk", async (importOriginal) => ({
  ...await importOriginal<typeof import("@sparlby/sdk")>(),
  platformAdminUnlock: unlock,
  platformAdminLookup: lookup,
  platformAdminBlock: block,
}));

describe("platform admin console", () => {
  it("uses a temporary read grant and does not echo the lookup email", async () => {
    const user = userEvent.setup();
    const uuid = "00000000-0000-4000-8000-000000000001";
    unlock.mockResolvedValue({
      response: new Response(null, { status: 200 }),
      data: { read_grant: "example-admin-grant", expires_in: 30 },
    });
    lookup.mockResolvedValue({
      response: new Response(null, { status: 200 }),
      data: {
        user_id: uuid,
        blocked: false,
        email_verified: true,
        workspace_count: 3,
        connected_account_count: 4,
        post_count: 5,
        published_post_count: 6,
      },
    });
    block.mockResolvedValue({ response: new Response(null, { status: 204 }) });
    render(<PlatformAdminConsole />);
    expect(screen.queryByRole("option", { name: "Find user" })).toBeNull();
    await user.type(screen.getByLabelText("Fresh authenticator code"), "123456");
    await user.click(screen.getByRole("button", { name: "Unlock admin view" }));
    expect(await screen.findByRole("status")).toHaveTextContent("unlocked");

    await user.selectOptions(screen.getByLabelText("Action"), "lookup");
    await user.type(screen.getByLabelText("Exact email or user ID"), "person@example.test");
    await user.click(screen.getByRole("button", { name: "Find user" }));
    expect(await screen.findByRole("heading", { name: "User summary" })).toBeInTheDocument();
    expect(screen.queryByText("person@example.test")).toBeNull();
    expect(screen.getByLabelText("Exact email or user ID")).toHaveValue("");
    expect(lookup).toHaveBeenCalledWith(expect.objectContaining({
      body: { read_grant: "example-admin-grant", lookup: "person@example.test" },
    }));

    await user.selectOptions(screen.getByLabelText("Action"), "block");
    await user.type(screen.getByLabelText(/^Reason for block user/), "Documented abuse");
    await user.type(screen.getByLabelText("Fresh authenticator code"), "654321");
    await user.click(screen.getByRole("button", { name: "Block user" }));
    expect(await screen.findByRole("status")).toHaveTextContent("User blocked");
    expect(block).toHaveBeenCalledWith(expect.objectContaining({
      path: { user_id: uuid },
      body: { proof: "654321", reason: "Documented abuse" },
    }));
  });
});
