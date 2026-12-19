import type { Loader } from 'esbuild'

/** Files a screen's scripts or styles may import, carried inside the bundle as data URLs. */
export const ASSET_LOADERS: Record<string, Loader> = Object.fromEntries(
  ['.woff', '.woff2', '.ttf', '.otf', '.eot', '.svg', '.png', '.jpg', '.jpeg', '.gif', '.webp'].map((extension) => [
    extension,
    'dataurl',
  ]),
)
