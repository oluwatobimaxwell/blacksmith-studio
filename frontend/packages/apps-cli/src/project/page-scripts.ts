export interface PageScript {
  /** As written in the page, relative to it. */
  src: string
  isModule: boolean
}

const SCRIPT = /<script\b([^>]*)>/gi
const SCRIPT_FILE = /\.(?:[cm]?js|[cm]?ts|tsx|jsx)$/
const SRC = /\bsrc\s*=\s*["']([^"']+)["']/i
const MODULE = /\btype\s*=\s*["']module["']/i

/** The scripts a screen's page loads from the bundle, which the CLI bundles; links elsewhere are left alone. */
export class PageScripts {
  static of(html: string): PageScript[] {
    return [...html.matchAll(SCRIPT)].flatMap(([, attributes = '']) => {
      const src = SRC.exec(attributes)?.[1]
      if (!src || /^(?:[a-z]+:)?\/\//i.test(src) || src.startsWith('/') || src.startsWith('data:')) return []
      return [{ src, isModule: MODULE.test(attributes) }]
    })
  }

  /** The page with each `.ts` script pointed at the `.js` it is bundled into. */
  static pointedAtJs(html: string): string {
    return html.replace(SCRIPT, (tag) =>
      tag.replace(SRC, (attribute, src: string) => attribute.replace(src, PageScripts.js(src))),
    )
  }

  /** Whether a file is a script, in any language the bundler takes. */
  static isScript(path: string): boolean {
    return SCRIPT_FILE.test(path)
  }

  static js(path: string): string {
    return path.replace(/\.(?:ts|mts|tsx|jsx)$/, '.js')
  }
}
