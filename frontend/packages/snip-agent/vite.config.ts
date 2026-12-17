import { resolve } from 'path'
import { defineConfig } from 'vitest/config'

/**
 * One classic script with SnapDOM inside, written where the team app serves it: `/snip.js`. A test environment loads
 * it with a plain `<script>` tag, so no modules and no chunks.
 */
export default defineConfig({
  // Every character outside ASCII escaped: a page with no charset of its own reads the script in its own encoding.
  esbuild: { charset: 'ascii' },
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'BlacksmithSnip',
      formats: ['iife'],
      fileName: () => 'snip.js',
    },
    outDir: resolve(__dirname, '../../apps/team/public'),
    emptyOutDir: false,
    copyPublicDir: false,
    minify: true,
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.spec.ts'],
  },
})
