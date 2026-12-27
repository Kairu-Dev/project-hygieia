import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {},
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    optimizePackageImports: ["@phosphor-icons/react"],
  },
};

export default withSentryConfig(nextConfig, {
  org: "kyle-soliman-project-hygieia",
  project: "project-hygieia",
  silent: !process.env.CI,
  widenClientFileUpload: true,
  webpack: {
    treeshake: {
      removeDebugLogging: true,
    },
    automaticVercelMonitors: true,
  },
});
