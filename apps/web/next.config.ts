import type { NextConfig } from "next";
import { securityHeaders } from "./lib/security/headers";

const apiInternal = process.env.SPARLBY_API_URL || process.env.MERA_API_URL || "http://api:8000";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // @sparlby/sdk (and @mera/sdk compat shim) ship TypeScript source; compile with the app.
  transpilePackages: ["@sparlby/sdk", "@mera/sdk"],
  async headers() {
    return [{ source: "/:path*", headers: [...securityHeaders] }];
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${apiInternal}/api/v1/:path*`,
      },
      {
        source: "/healthz",
        destination: `${apiInternal}/healthz`,
      },
      {
        source: "/readyz",
        destination: `${apiInternal}/readyz`,
      },
      {
        source: "/docs",
        destination: `${apiInternal}/api/v1/docs`,
      },
      {
        source: "/redoc",
        destination: `${apiInternal}/api/v1/redoc`,
      },
      {
        source: "/openapi.json",
        destination: `${apiInternal}/api/v1/openapi.json`,
      },
    ];
  },
};

export default nextConfig;
