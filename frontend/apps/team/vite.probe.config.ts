import { resolve } from 'node:path'
import { mergeConfig } from 'vite'
import base from './vite.config'

const uiKit = resolve(__dirname, '../../packages/ui-kit/src')
// The address the probe's handlers answer (`LEDGER.apiUrl`), whatever this machine's `.env` says: the realtime socket reads it.
process.env.VITE_API_URL = 'http://localhost:8000'

const PREVIEW_HOST = 'ldg-106.preview.useledger.io'

/** The team app's config, letting Vite serve files from the main checkout too: this worktree's `node_modules` is a
 *  link to it, and fonts and package sources resolve there. `@blacksmith/ui-kit` is pointed at this worktree's copy,
 *  the one `@ui-kit/*` reads, so the kit loads once: twice, its Prism refinements wrap the same grammar twice. For the
 *  screenshot probe only. */
export default mergeConfig(base, {
  resolve: {
    alias: [
      { find: /^@blacksmith\/ui-kit$/, replacement: resolve(uiKit, 'index.ts') },
      { find: /^@blacksmith\/ui-kit\/fonts\.css$/, replacement: resolve(uiKit, 'theme/fonts.css') },
      { find: /^@blacksmith\/ui-kit\/(.*)$/, replacement: `${uiKit}/$1` },
    ],
  },
  server: {
    fs: { allow: ['../..'] },
    // The stand-in Ledger page is served as its feature environment's own address, which the capture browser maps here.
    allowedHosts: [PREVIEW_HOST],
  },
  plugins: [
    {
      name: 'probe-preview-site',
      configureServer(server) {
        server.middlewares.use((request, _response, next) => {
          if (request.url === '/overdue') request.url = '/probe-site.html'
          next()
        })
      },
    },
  ],
})
