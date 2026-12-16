/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

const testUtilsRoot = resolve(__dirname, '../test-utils/src')
const uiKitRoot = resolve(__dirname, '../ui-kit/src')

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@ui-kit': uiKitRoot,
      '@blacksmith/test-utils': resolve(testUtilsRoot, 'index.ts'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    // Room for a spec that types and clicks through a form while the whole suite runs in parallel.
    testTimeout: 15_000,
    setupFiles: [resolve(testUtilsRoot, 'setup.ts')],
    include: ['src/**/*.spec.{ts,tsx}'],
    css: true,
    server: {
      deps: {
        inline: ['@chakra-ui/react'],
      },
    },
    alias: [
      {
        find: /^@zag-js\/focus-visible/,
        replacement: resolve(testUtilsRoot, 'mocks/zag-focus-visible.ts'),
      },
    ],
  },
})
