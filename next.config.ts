import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  experimental: {
    // Use the TypeScript 5 compiler API; detached CLI output is unavailable
    // in this workspace. Build-time type errors remain enabled.
    useTypeScriptCli: false,
  },
}

export default nextConfig
