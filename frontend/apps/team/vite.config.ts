/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { sentryVitePlugin } from '@sentry/vite-plugin'
import { resolve } from 'path'
import { vendorChunk } from '../../vite.vendor-chunks'
import { DEP_SCAN_ENTRIES } from '../../vite.dep-scan'

// Vercel exposes the commit it is building; a local build has no
// commit to name and gets an empty string, which `wire.ts` reads as
// "no release" rather than inventing one.
const release = process.env.VERCEL_GIT_COMMIT_SHA ?? ''

// Source maps upload only when there is a token to upload them with, so
// a build without one still succeeds — it just produces minified stack
// traces. `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT` are set
// in Vercel, never committed.
const sentryAuthToken = process.env.SENTRY_AUTH_TOKEN

const uiKitRoot = resolve(__dirname, '../../packages/ui-kit/src')
const testUtilsRoot = resolve(__dirname, '../../packages/test-utils/src')

export default defineConfig({
  plugins: [
    // The React Compiler memoises components and hooks that keep the Rules of React, so a redraw of the studio (a
    // streamed reply, a keystroke) stops where props are unchanged. What it cannot prove safe it leaves as written.
    react({ babel: { plugins: [['babel-plugin-react-compiler', { target: '19' }]] } }),
    ...(sentryAuthToken
      ? [
          sentryVitePlugin({
            authToken: sentryAuthToken,
            org: process.env.SENTRY_ORG,
            project: process.env.SENTRY_PROJECT,
            release: { name: release || undefined },
            sourcemaps: {
              // Uploaded, then removed from the build output. Shipping
              // them would put the unminified source on a public URL
              // for anyone who opens devtools.
              filesToDeleteAfterUpload: ['./dist/**/*.map'],
            },
          }),
        ]
      : []),
  ],
  define: {
    __APP_RELEASE__: JSON.stringify(release),
  },
  build: {
    // Only generated when there is somewhere to send them. `hidden`
    // keeps the `//# sourceMappingURL=` comment out of the bundles, and
    // the plugin deletes the files after upload — so the source is
    // readable in Sentry and nowhere else. With no token we skip them
    // entirely rather than leave unreferenced maps sitting in `dist/`
    // for Vercel to serve at a guessable URL.
    sourcemap: sentryAuthToken ? ('hidden' as const) : false,
    rollupOptions: {
      output: { manualChunks: vendorChunk },
    },
  },
  optimizeDeps: {
    entries: DEP_SCAN_ENTRIES,
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@ui-kit': uiKitRoot,
      '@blacksmith/test-utils': resolve(testUtilsRoot, 'index.ts'),
    },
  },
  server: {
    port: 5176,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    // Room for a spec that types and clicks through a form while the whole suite runs in parallel.
    testTimeout: 15_000,
    setupFiles: [resolve(testUtilsRoot, 'setup.ts'), resolve(__dirname, 'src/__tests__/setup.ts')],
    include: ['src/**/*.spec.{ts,tsx}'],
    css: true,
    // Pinned rather than inherited from `.env`. The msw handlers
    // register on this origin, so a developer pointing their local
    // `VITE_API_URL` at another port made every request in every
    // project-scoped spec unhandled — which reads as the page being
    // broken rather than the fixture.
    env: { VITE_API_URL: 'http://localhost:8000' },
    server: {
      deps: {
        // Force inline so the alias below applies inside Chakra's compiled bundle
        inline: ['@chakra-ui/react'],
      },
    },
    alias: [
      {
        // Stub @zag-js/focus-visible — it monkey-patches
        // HTMLElement.prototype.focus which jsdom locks down. The real
        // behavior isn't needed for unit tests.
        find: /^@zag-js\/focus-visible/,
        replacement: resolve(testUtilsRoot, 'mocks/zag-focus-visible.ts'),
      },
    ],
  },
})
