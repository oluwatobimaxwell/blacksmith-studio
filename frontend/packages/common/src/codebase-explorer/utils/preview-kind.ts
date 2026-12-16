import { extensionOf } from './file-name'

/**
 * The kinds of second form a file can have.
 *
 * Deliberately a closed list rather than a fallback, because most of
 * a codebase has no second form at all: a `.py`, a `.ts`, a `.sql`,
 * a Dockerfile — the source is the artifact, and there is nothing
 * else to render. Offering a Preview tab on those would mean showing
 * either the same thing twice or an empty panel, which is worse than
 * not offering it.
 *
 * These four are the ones that genuinely read differently from how
 * they are written.
 */
export type PreviewKind = 'markdown' | 'svg' | 'table' | 'html'

const BY_EXTENSION: Record<string, PreviewKind> = {
  md: 'markdown',
  mdx: 'markdown',
  markdown: 'markdown',

  svg: 'svg',

  csv: 'table',
  tsv: 'table',

  html: 'html',
  htm: 'html',
}

export function previewKindOf(path: string): PreviewKind | null {
  return BY_EXTENSION[extensionOf(path)] ?? null
}

/**
 * Which view a previewable file opens on.
 *
 * Three of the four open rendered, because the rendered form is the
 * reason the file exists: a README is written to be read, an SVG is a
 * picture, a CSV is a table.
 *
 * HTML is the exception and opens as source. In the repositories this
 * page serves, an `.html` file is almost always a Django template
 * full of `{% %}` tags or the one-line shell a bundler injects into —
 * so its rendered form is either broken or blank, and showing that
 * first would look like the preview was broken rather than the file
 * being a fragment. The tab is still there for the static pages where
 * it does mean something.
 */
export function opensRenderedFor(kind: PreviewKind): boolean {
  return kind !== 'html'
}
