import type { Plugin } from 'esbuild'
import { extname } from 'node:path'
import { ASSET_LOADERS } from './asset-loaders.js'

/** A stylesheet's `url()` to any other kind of file is left as written, not a reason to fail the screen. */
export const leaveOtherUrls: Plugin = {
  name: 'leave-other-urls',
  setup(bundler) {
    bundler.onResolve({ filter: /.*/ }, ({ path, kind }) =>
      kind === 'url-token' && !(extname(path.split(/[?#]/)[0] ?? '').toLowerCase() in ASSET_LOADERS)
        ? { path, external: true }
        : undefined,
    )
  },
}
