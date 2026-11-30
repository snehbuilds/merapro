import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import localFont from "next/font/local";
import Script from "next/script";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { THEME_PREPAINT_SCRIPT } from "@/lib/theme";
import "./globals.css";

/*
 * IBM Plex, self-hosted from the pinned @fontsource packages (the same Google
 * Fonts latin subsets, SIL OFL 1.1). next/font/local bundles them into the app:
 * no request to Google at build time or at runtime, so builds work offline and
 * behind a TLS-intercepting proxy (P2-M0.5), and the product stays self-hosted
 * (docs/12 F1.4). Weights match the sparlby.css @import.
 */
const cabinetGrotesk = localFont({
  src: [{ path: "./fonts/CabinetGrotesk-Variable.woff2", weight: "100 900", style: "normal" }],
  display: "swap",
  variable: "--font-cabinet-grotesk",
});

const satoshi = localFont({
  src: [
    { path: "./fonts/Satoshi-Variable.woff2", weight: "300 900", style: "normal" },
    { path: "./fonts/Satoshi-VariableItalic.woff2", weight: "300 900", style: "italic" },
  ],
  display: "swap",
  variable: "--font-satoshi",
});

const plexCondensed = localFont({
  src: [
    {
      path: "../node_modules/@fontsource/ibm-plex-sans-condensed/files/ibm-plex-sans-condensed-latin-500-normal.woff2",
      weight: "500",
    },
    {
      path: "../node_modules/@fontsource/ibm-plex-sans-condensed/files/ibm-plex-sans-condensed-latin-600-normal.woff2",
      weight: "600",
    },
  ],
  display: "swap",
  variable: "--font-plex-condensed",
});

const plexMono = localFont({
  src: [
    { path: "../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2", weight: "500" },
  ],
  display: "swap",
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  title: { default: "Sparlby", template: "%s · Sparlby" },
  description: "Small spark. Big reach. Create once, fly everywhere with human approval on every post.",
  applicationName: "Sparlby",
};

export const viewport: Viewport = {
  themeColor: "#F8F1E5",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    // data-theme is set by the pre-paint script before hydration, so React must
    // not warn that the server-rendered <html> attributes differ.
    <html
      lang="en"
      data-theme="light"
      data-palette="sparlby"
      suppressHydrationWarning
      className={`${cabinetGrotesk.variable} ${satoshi.variable} ${plexCondensed.variable} ${plexMono.variable}`}
    >
      <body>
        <Script id="theme-prepaint" nonce={nonce} strategy="afterInteractive">
          {THEME_PREPAINT_SCRIPT}
        </Script>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
