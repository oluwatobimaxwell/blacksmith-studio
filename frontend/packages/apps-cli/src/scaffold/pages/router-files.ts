import { PageNames } from './page-names.js'
import { PATH_MARK, pathLine, ROUTE_MARK, routeLine } from './router-lines.js'

/** A React app's `ui/router/`, with its pages and their paths. */
export function routerFiles(pages: [PageNames, string][]): Record<string, string> {
  return {
    'ui/router/paths.ts': `/** Every page's path. Build one with a parameter with \`buildPath(Path.Ticket, { id })\`, never by hand. */
export enum Path {
${pages.map(([page, path]) => pathLine(page, path)).join('\n')}
${PATH_MARK}
}
`,
    'ui/router/routes.tsx': `import type { RouteObject } from 'react-router-dom'
import { Path } from './paths'

/** The app's pages, each loaded when it opens. \`blacksmith-apps add page <name>\` adds one. */
export const routes: RouteObject[] = [
${pages.map(([page]) => routeLine(page)).join('\n')}
${ROUTE_MARK}
]
`,
  }
}

/** The starter's pages: its tickets, one ticket, and the page for a route it lacks. */
export const STARTER_PAGES: [PageNames, string][] = [
  [new PageNames('tickets'), '/'],
  [new PageNames('ticket'), '/tickets/:id'],
  [new PageNames('not-found'), '*'],
]
