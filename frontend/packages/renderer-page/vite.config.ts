import { defineConfig } from 'vite'

/** The page the renderer's browser opens, with every job in it. */
export default defineConfig({
  build: { outDir: 'dist', emptyOutDir: true },
})
