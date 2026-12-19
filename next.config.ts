import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Next's agent rules live in CLAUDE.md instead of a generated AGENTS.md.
  agentRules: false,
};

export default nextConfig;
