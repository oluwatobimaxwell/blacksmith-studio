import type { NextConfig } from 'next'
import path from 'node:path'

const uiKitRoot = path.resolve(__dirname, '../../packages/ui-kit/src')
const frontendRoot = path.resolve(__dirname, '../..')

// Built as plain static files into `out/`, which Vercel serves as-is. Opt-in
// through the environment so `next dev` keeps its dev server features.
const isStaticExport = process.env.NEXT_OUTPUT === 'export'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@blacksmith/common', '@blacksmith/ui-kit'],
  experimental: {
    // The kit is one barrel: without this, one import pulls in every component.
    optimizePackageImports: ['@blacksmith/ui-kit'],
  },
  outputFileTracingRoot: frontendRoot,
  ...(isStaticExport ? { output: 'export' as const } : {}),
  images: { unoptimized: true },
  turbopack: {
    root: frontendRoot,
    resolveAlias: { '@ui-kit': uiKitRoot },
  },
  webpack: (config) => {
    config.resolve.alias = { ...(config.resolve.alias ?? {}), '@ui-kit': uiKitRoot }
    return config
  },
}

export default nextConfig
