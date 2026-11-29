/*
 * Theme mode (system | light | dark) and visual palette (sparlby | mulberry |
 * espresso | electric | forest) store. Persisted in localStorage and applied
 * to <html> via data-theme and data-palette before first paint.
 */

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";
export type ThemePaletteId = "sparlby" | "mulberry" | "espresso" | "electric" | "forest";

export interface ThemePaletteMeta {
  id: ThemePaletteId;
  name: string;
  swatches: readonly [string, string, string, string];
}

export const THEME_PALETTES: readonly ThemePaletteMeta[] = [
  {
    id: "sparlby",
    name: "Sparlby",
    swatches: ["#A51D35", "#292323", "#F8F1E5", "#EDAB9E"],
  },
  {
    id: "mulberry",
    name: "Mulberry",
    swatches: ["#48283C", "#C8DFAC", "#FFF5E9", "#B995A7"],
  },
  {
    id: "espresso",
    name: "Espresso",
    swatches: ["#30231F", "#FFAE80", "#FFF5E8", "#A18B7C"],
  },
  {
    id: "electric",
    name: "Electric Blue",
    swatches: ["#2563EB", "#FFFFFF", "#1E40AF", "#93C5FD"],
  },
  {
    id: "forest",
    name: "Forest Sage",
    swatches: ["#152922", "#0D7A5F", "#F2F8F5", "#8DBCA9"],
  },
] as const;

export const THEME_STORAGE_KEY = "mera-theme";
export const PALETTE_STORAGE_KEY = "sparlby-palette";

const VALID_PALETTES = new Set<string>(THEME_PALETTES.map((p) => p.id));

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

export function isThemePalette(value: unknown): value is ThemePaletteId {
  return typeof value === "string" && VALID_PALETTES.has(value);
}

/**
 * Runs inline in <head> before first paint, so there is no flash of the wrong
 * theme or palette. Kept dependency-free and tiny; mirrors compute() below.
 */
export const THEME_PREPAINT_SCRIPT = `(function(){try{var k=${JSON.stringify(
  THEME_STORAGE_KEY,
)};var pk=${JSON.stringify(
  PALETTE_STORAGE_KEY,
)};var p=localStorage.getItem(k);var pref=(p==="light"||p==="dark"||p==="system")?p:"system";var sys=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var res=pref==="system"?sys:pref;document.documentElement.setAttribute("data-theme",res);var pal=localStorage.getItem(pk);var valid={sparlby:1,mulberry:1,espresso:1,electric:1,forest:1};document.documentElement.setAttribute("data-palette",valid[pal]?pal:"sparlby");}catch(e){document.documentElement.setAttribute("data-theme","light");document.documentElement.setAttribute("data-palette","sparlby");}})();`;

export function resolveTheme(pref: ThemePreference, system: ResolvedTheme): ResolvedTheme {
  return pref === "system" ? system : pref;
}

/* --- External store, read with useSyncExternalStore ----------------------- */

export interface ThemeSnapshot {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  palette: ThemePaletteId;
}

const SERVER_SNAPSHOT: ThemeSnapshot = {
  preference: "system",
  resolved: "light",
  palette: "sparlby",
};

let snapshot: ThemeSnapshot | null = null;
const listeners = new Set<() => void>();
let mediaBound = false;

function readSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(raw) ? raw : "system";
  } catch {
    return "system";
  }
}

function readStoredPalette(): ThemePaletteId {
  if (typeof window === "undefined") return "sparlby";
  try {
    const raw = window.localStorage.getItem(PALETTE_STORAGE_KEY);
    return isThemePalette(raw) ? raw : "sparlby";
  } catch {
    return "sparlby";
  }
}

function ensureMediaListener() {
  if (mediaBound || typeof window === "undefined" || typeof window.matchMedia !== "function") return;
  mediaBound = true;
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => {
    const current = getThemeSnapshot();
    if (current.preference === "system") {
      apply({
        preference: "system",
        resolved: readSystemTheme(),
        palette: current.palette,
      });
    }
  };
  mq.addEventListener("change", onChange);
}

function compute(): ThemeSnapshot {
  const preference = readStoredPreference();
  const palette = readStoredPalette();
  return {
    preference,
    resolved: resolveTheme(preference, readSystemTheme()),
    palette,
  };
}

function apply(next: ThemeSnapshot) {
  snapshot = next;
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", next.resolved);
    document.documentElement.setAttribute("data-palette", next.palette);
  }
  listeners.forEach((l) => l());
}

export function getThemeSnapshot(): ThemeSnapshot {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  ensureMediaListener();
  if (!snapshot) snapshot = compute();
  return snapshot;
}

export function getServerThemeSnapshot(): ThemeSnapshot {
  return SERVER_SNAPSHOT;
}

export function subscribeTheme(listener: () => void): () => void {
  ensureMediaListener();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setThemePreference(preference: ThemePreference) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    /* storage blocked: still apply for this page view */
  }
  const current = getThemeSnapshot();
  apply({
    preference,
    resolved: resolveTheme(preference, readSystemTheme()),
    palette: current.palette,
  });
}

export function setThemePalette(palette: ThemePaletteId) {
  try {
    window.localStorage.setItem(PALETTE_STORAGE_KEY, palette);
  } catch {
    /* storage blocked: still apply for this page view */
  }
  const current = getThemeSnapshot();
  apply({
    ...current,
    palette,
  });
}
