import { describe, expect, it } from "vitest";
import { NAV_GROUPS, PALETTE_ORDER, SCREENS, paletteScreens, screenFromPath, screenHref, visibleNav } from "@/lib/nav";
import { resolveTheme, THEME_PALETTES } from "@/lib/theme";

describe("navigation model", () => {
  it("covers every screen exactly once in the rail and the palette", () => {
    const ids = Object.keys(SCREENS).sort();
    expect(NAV_GROUPS.flatMap((g) => g.items).sort()).toEqual(ids);
    expect([...PALETTE_ORDER].sort()).toEqual(ids);
  });

  it("hides Phase 2 screens behind feature flags", () => {
    const off = { inbox: false, mcp: false };
    const navIds = visibleNav(off).flatMap((g) => g.items.map((s) => s.id));
    expect(navIds).not.toContain("inbox");
    expect(navIds).not.toContain("mcp");
    expect(paletteScreens(off).map((s) => s.id)).not.toContain("inbox");

    const on = { inbox: true, mcp: true };
    expect(visibleNav(on).flatMap((g) => g.items.map((s) => s.id))).toContain("mcp");
  });

  it("keeps the sparlby.js rail group order", () => {
    expect(visibleNav().map((g) => g.label)).toEqual(["Work", "Content", "Accounts", "System"]);
  });

  it("finds the screen from a workspace path", () => {
    expect(screenFromPath("/w/acme/approvals")).toBe("approvals");
    expect(screenFromPath("/w/acme/settings")).toBe("settings");
    expect(screenFromPath("/w/acme/settings/general")).toBe("settings");
    expect(screenFromPath("/w/acme/settings/ai")).toBe("settings");
    expect(screenFromPath("/w/acme/settings/developer")).toBe("settings");
    expect(screenFromPath("/w/acme/nope")).toBeUndefined();
    expect(screenFromPath("/")).toBeUndefined();
  });

  it("links settings screen to general settings subpage", () => {
    expect(screenHref("acme", "settings")).toBe("/w/acme/settings/general");
    expect(screenHref("acme", "dashboard")).toBe("/w/acme/dashboard");
  });
});

describe("theme", () => {
  it("resolves light, dark, and system theme preferences", () => {
    expect(resolveTheme("system", "dark")).toBe("dark");
    expect(resolveTheme("system", "light")).toBe("light");
    expect(resolveTheme("light", "dark")).toBe("light");
    expect(resolveTheme("dark", "light")).toBe("dark");
  });

  it("exposes at least 5 distinct color palettes", () => {
    expect(THEME_PALETTES.length).toBeGreaterThanOrEqual(5);
    expect(new Set(THEME_PALETTES.map((p) => p.id)).size).toBe(THEME_PALETTES.length);
  });
});
