import { build, type Plugin } from 'esbuild'
import { ASSET_LOADERS } from './asset-loaders.js'
import { leaveOtherUrls } from './leave-other-urls.js'

/** A screen is one script per page, so a stylesheet it imports, with its fonts and images, goes inside that script
 *  and is put on the page as a `<style>` when the script runs. A `.module.css` also gives its class names, as
 *  esbuild's CSS modules do. */
export const inlineCssPlugin: Plugin = {
  name: 'inline-css',
  setup(bundler) {
    bundler.onLoad({ filter: /\.css$/ }, async ({ path }) => {
      const built = await build({
        stdin: {
          contents: `import * as css from ${JSON.stringify(path)}\nexport default css.default ?? {}`,
          resolveDir: '/',
          loader: 'js',
        },
        bundle: true,
        write: false,
        minify: true,
        format: 'esm',
        outdir: 'out',
        logLevel: 'silent',
        loader: ASSET_LOADERS,
        plugins: [leaveOtherUrls],
      })
      const css = built.outputFiles.find((file) => file.path.endsWith('.css'))?.text ?? ''
      const names = built.outputFiles.find((file) => file.path.endsWith('.js'))?.text ?? 'export default {}'
      return {
        contents: `const style = document.createElement('style'); style.textContent = ${JSON.stringify(css)}; document.head.appendChild(style)\n${names}`,
        loader: 'js',
      }
    })
  },
}
