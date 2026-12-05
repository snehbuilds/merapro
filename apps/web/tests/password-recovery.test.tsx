// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ForgotPassword, ResetPassword } from "@/components/auth/password-recovery";

const requestPasswordReset = vi.fn();
const resetPassword = vi.fn();
vi.mock("@sparlby/sdk", () => ({
  requestPasswordReset: (...args: unknown[]) => requestPasswordReset(...args),
  resetPassword: (...args: unknown[]) => resetPassword(...args),
}));
vi.mock("@/lib/api/browser", () => ({
  browserApi: {},
  settle: async (result: unknown) => result,
}));

beforeEach(() => {
  requestPasswordReset.mockReset().mockResolvedValue({ ok: true });
  resetPassword.mockReset().mockResolvedValue({ ok: true });
});
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

describe("Password recovery", () => {
  it("requests a reset and gives the same generic confirmation", async () => {
    const user = userEvent.setup();
    render(<ForgotPassword />);
    await user.type(screen.getByLabelText("Email"), "user@example.com");
    await user.click(screen.getByRole("button", { name: "Request reset link" }));
    expect(await screen.findByRole("status")).toHaveTextContent(/if that address has a password-based/i);
    expect(requestPasswordReset).toHaveBeenCalledWith({
      client: {},
      body: { email: "user@example.com" },
    });
  });

  it("removes the fragment and only submits the token after confirmation", async () => {
    const user = userEvent.setup();
    const token = "sp_pw_" + "x".repeat(43);
    window.history.replaceState(null, "", "/reset-password#token=" + token);
    render(<StrictMode><ResetPassword /></StrictMode>);
    await screen.findByLabelText("New password");
    expect(window.location.hash).toBe("");
    expect(resetPassword).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("New password"), "river lime bicycle 99");
    await user.type(screen.getByLabelText("Confirm new password"), "river lime bicycle 99");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByRole("status")).toHaveTextContent(/sessions were signed out/i);
    expect(resetPassword).toHaveBeenCalledWith({
      client: {},
      body: { token, password: "river lime bicycle 99" },
    });
  });
});
