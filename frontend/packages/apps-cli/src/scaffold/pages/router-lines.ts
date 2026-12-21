import type { PageNames } from './page-names.js'

/** Where `add page` puts a page's lines in `ui/router/`, kept in the starter's files. */
export const PATH_MARK = '  // blacksmith:path'
export const ROUTE_MARK = '  // blacksmith:route'

/** A page's member of the `Path` enum. */
export function pathLine(page: PageNames, path: string): string {
  return `  ${page.member} = '${path}',`
}

/** A page's route, its code loaded when it opens. */
export function routeLine(page: PageNames): string {
  return [
    '  {',
    `    path: Path.${page.member},`,
    `    lazy: async () => ({ Component: (await import('../${page.module}')).${page.component} }),`,
    '  },',
  ].join('\n')
}
