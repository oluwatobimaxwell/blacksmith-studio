/** The language a starter's backend is written in. */
export type ServerLanguage = 'ts' | 'js'

/** A new app's backend, already split as an app grows it: `index` only wires, each route and tool has its own file,
 *  and the rules live in a service. In TypeScript, the shape the tab reads is in `shared/`, which both sides import. */
export function starterServerFiles(language: ServerLanguage): Record<string, string> {
  const ts = language === 'ts'
  const from = (path: string) => (ts ? path : `${path}.js`)
  const index = (folder: string) => (ts ? folder : `${folder}/index.js`)
  const files: Record<string, string> = {
    [`server/index.${language}`]: `import { AppServer } from '@blacksmith/apps-sdk/server'
import { routes } from '${index('./routes')}'
import { tools } from '${index('./tools')}'

new AppServer({ routes, tools }).listen()
`,
    [`server/routes/index.${language}`]: `${ts ? "import type { AppRoute } from '@blacksmith/apps-sdk/server'\n" : ''}import { getTicketSummary } from '${from('./get-ticket-summary')}'

export const routes${ts ? ': AppRoute[]' : ''} = [getTicketSummary]
`,
    [`server/routes/get-ticket-summary.${language}`]: `${ts ? "import type { AppRoute } from '@blacksmith/apps-sdk/server'\n" : ''}import { TicketSummaries } from '${from('../services/ticket-summaries')}'

/** GET /ticket-summary: how many of the project's tickets are open. */
export const getTicketSummary${ts ? ': AppRoute' : ''} = {
  method: 'GET',
  path: '/ticket-summary',
  run: ({ request }) => new TicketSummaries(request).summary(),
}
`,
    [`server/services/ticket-summaries.${language}`]: `${ts ? "import type { StudioRequest } from '@blacksmith/apps-sdk/server'\nimport type { TicketSummary } from '../../shared/ticket-summary'\n\n" : ''}/** The project's tickets, summed up for the tab. */
export class TicketSummaries {
  constructor(${ts ? 'private readonly request: StudioRequest' : 'request'}) {${ts ? '' : '\n    this.request = request\n  '}}

  async summary()${ts ? ': Promise<TicketSummary>' : ''} {
    const tickets = await this.request.studio.getTickets({ is_open: true })
    return { open: tickets.count }
  }
}
`,
    [`server/tools/index.${language}`]: `${ts ? "import type { AppTool } from '@blacksmith/apps-sdk/server'\n" : ''}import { greet } from '${from('./greet')}'

export const tools${ts ? ': AppTool[]' : ''} = [greet]
`,
    [`server/tools/greet.${language}`]: `${ts ? "import type { AppTool } from '@blacksmith/apps-sdk/server'\n\n" : ''}/** greet: the agent says hello to someone by name. */
export const greet${ts ? ': AppTool<{ name: string }>' : ''} = {
  name: 'greet',
  inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
  run: ({ name }) => \`Hello, \${name}.\`,
}
`,
  }
  if (ts) {
    files['shared/ticket-summary.ts'] =
      `/** What the tab shows of the project's tickets: GET /ticket-summary's answer. */
export interface TicketSummary {
  open: number
}
`
  }
  return files
}
