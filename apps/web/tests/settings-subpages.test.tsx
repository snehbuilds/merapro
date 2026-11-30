// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SETTINGS_TABS, SettingsNav } from "@/components/settings/settings-nav";

let currentPath = "/w/snehbuilds/settings/general";
vi.mock("next/navigation", () => ({
  usePathname: () => currentPath,
}));

afterEach(cleanup);

describe("Settings Subpages Navigation", () => {
  it("defines all 6 categorized settings subpages", () => {
    expect(SETTINGS_TABS.map((t) => t.id)).toEqual([
      "general",
      "ai",
      "integrations",
      "developer",
      "security",
      "notifications",
    ]);
  });

  it("renders navigation links with correct hrefs", () => {
    currentPath = "/w/snehbuilds/settings/general";
    render(<SettingsNav slug="snehbuilds" />);

    expect(screen.getByRole("link", { name: /general/i }).getAttribute("href")).toBe(
      "/w/snehbuilds/settings/general",
    );
    expect(screen.getByRole("link", { name: /ai & media/i }).getAttribute("href")).toBe(
      "/w/snehbuilds/settings/ai",
    );
    expect(screen.getByRole("link", { name: /integrations/i }).getAttribute("href")).toBe(
      "/w/snehbuilds/settings/integrations",
    );
    expect(screen.getByRole("link", { name: /developer/i }).getAttribute("href")).toBe(
      "/w/snehbuilds/settings/developer",
    );
    expect(screen.getByRole("link", { name: /security/i }).getAttribute("href")).toBe(
      "/w/snehbuilds/settings/security",
    );
    expect(screen.getByRole("link", { name: /data & alerts/i }).getAttribute("href")).toBe(
      "/w/snehbuilds/settings/notifications",
    );
  });

  it("marks active page with aria-current", () => {
    currentPath = "/w/snehbuilds/settings/ai";
    const { rerender } = render(<SettingsNav slug="snehbuilds" />);

    expect(screen.getByRole("link", { name: /ai & media/i }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: /general/i }).getAttribute("aria-current")).toBeNull();

    currentPath = "/w/snehbuilds/settings/developer";
    rerender(<SettingsNav slug="snehbuilds" />);

    expect(screen.getByRole("link", { name: /developer/i }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: /ai & media/i }).getAttribute("aria-current")).toBeNull();
  });
});
