import { build, type Loader, type Plugin } from 'esbuild'

/** Files a screen's scripts or styles may import, carried inside the bundle as data URLs. */
export const ASSET_LOADERS: Record<string, Loader> = Object.fromEntries(
  ['.woff', '.woff2', '.ttf', '.otf', '.eot', '.svg', '.png', '.jpg', '.jpeg', '.gif', '.webp'].map((extension) => [
    extension,
    'dataurl',
  ]),
)

/** A screen is one script per page, so a stylesheet it imports, with its fonts and images, goes inside that script
 *  and is put on the page as a `<style>` when the script runs. */
export const inlineCssPlugin: Plugin = {
  name: 'inline-css',
  setup(bundler) {
    bundler.onLoad({ filter: /\.css$/ }, async ({ path }) => {
      const built = await build({
        entryPoints: [path],
        bundle: true,
        write: false,
        minify: true,
        logLevel: 'silent',
        loader: ASSET_LOADERS,
      })
      const css = built.outputFiles[0]?.text ?? ''
      return {
        contents: `const style = document.createElement('style'); style.textContent = ${JSON.stringify(css)}; document.head.appendChild(style)`,
        loader: 'js',
      }
    })
  },
}
