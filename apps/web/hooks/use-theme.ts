"use client";

import { useSyncExternalStore } from "react";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  setThemePalette,
  setThemePreference,
  subscribeTheme,
} from "@/lib/theme";

export function useTheme() {
  const { preference, resolved, palette } = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );
  return {
    preference,
    resolved,
    palette,
    setPreference: setThemePreference,
    setPalette: setThemePalette,
  };
}
