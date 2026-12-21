import { realpath } from 'node:fs/promises'
import { join } from 'node:path'
import type { InlineConfig } from 'vite'

/** How Vite reads an app's screens, the same for an upload's build and `dev`'s server. The CLI owns it: an app keeps
 *  no config of its own. */
export class ScreenConfig {
  static async of(dir: string): Promise<InlineConfig> {
    // Loaded here, so commands that serve no screens never pay for Vite's React plugin.
    const { default: react } = await import('@vitejs/plugin-react')
    return {
      // Vite names each file by its path under the root, so it is the folder's real path, behind any link.
      root: join(await realpath(dir), 'ui'),
      configFile: false,
      publicDir: false,
      logLevel: 'silent',
      plugins: [react()],
      // Inline, so no PostCSS config above the app's folder is picked up.
      css: { postcss: {} },
    }
  }
}
