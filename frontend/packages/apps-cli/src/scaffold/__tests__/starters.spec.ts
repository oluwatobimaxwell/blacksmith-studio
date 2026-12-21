import { PlainStarter } from '../plain-starter'
import { ReactStarter } from '../react-starter'

describe('starters', () => {
  it('should start a React app as one entry with pages, split as it should grow', () => {
    const files = ReactStarter.files('acme.roadmap', 'Roadmap')

    expect(Object.keys(files).sort()).toEqual([
      '.gitignore',
      'AGENTS.md',
      'manifest.json',
      'package.json',
      'server/index.ts',
      'server/routes/get-ticket-summary.ts',
      'server/routes/index.ts',
      'server/services/ticket-summaries.ts',
      'server/tools/greet.ts',
      'server/tools/index.ts',
      'shared/ticket-summary.ts',
      'tsconfig.json',
      'ui/api/query-keys.ts',
      'ui/api/use-open-tickets.ts',
      'ui/api/use-ticket-summary.ts',
      'ui/api/use-ticket.ts',
      'ui/components/open-ticket-count.tsx',
      'ui/index.html',
      'ui/main.tsx',
      'ui/pages/not-found/not-found.tsx',
      'ui/pages/ticket/components/ticket-details.tsx',
      'ui/pages/ticket/ticket.tsx',
      'ui/pages/tickets/components/ticket-list.tsx',
      'ui/pages/tickets/tickets.tsx',
      'ui/router/paths.ts',
      'ui/router/routes.tsx',
    ])
    const manifest = JSON.parse(files['manifest.json']!)
    expect(manifest.server.entry).toBe('server/index.ts')
    expect(manifest.adds.tab).toEqual({ route: '/' })
    expect(files['ui/main.tsx']).toContain('renderApp(routes)')
    expect(files['ui/router/paths.ts']).toContain("Ticket = '/tickets/:id',")
    expect(files['ui/router/routes.tsx']).toContain("(await import('../pages/ticket/ticket')).TicketPage")
    expect(files['ui/pages/tickets/components/ticket-list.tsx']).toContain('buildPath(Path.Ticket, { id: ticket.id })')
    expect(files['server/index.ts']).toContain('new AppServer({ routes, tools })')
    expect(JSON.parse(files['tsconfig.json']!).include).toEqual(['ui', 'server', 'shared'])
    expect(JSON.parse(files['package.json']!).dependencies).toHaveProperty('@blacksmith/apps-react')
  })

  it('should start a plain app with no framework, its backend split the same way', () => {
    const files = PlainStarter.files('acme.roadmap', 'Roadmap')

    expect(JSON.parse(files['manifest.json']!).adds.tab).toEqual({ ui: 'ui/tab/index.html' })
    expect(files['ui/tab/main.js']).toContain("studio.server.get('ticket-summary')")
    expect(files['server/index.js']).toContain("from './routes/index.js'")
    expect(files['server/services/ticket-summaries.js']).toContain('this.request = request')
    expect(files['server/routes/get-ticket-summary.js']).not.toContain('AppRoute')
    expect(files).not.toHaveProperty('shared/ticket-summary.ts')
    expect(JSON.parse(files['package.json']!).dependencies).toEqual({ '@blacksmith/apps-sdk': '^0.1.0' })
  })

  it('should tell the agent building it how a Studio app is put together, and keep packages out of git', () => {
    const files = ReactStarter.files('acme.roadmap', 'Roadmap')

    expect(files['AGENTS.md']).toContain('# Roadmap: a Blacksmith Studio app')
    expect(files['AGENTS.md']).toContain('@blacksmith/apps-react/README.md')
    expect(files['AGENTS.md']).toContain('One of each per file')
    expect(files['AGENTS.md']).toContain('about 300 lines')
    expect(files['AGENTS.md']).toContain('blacksmith-apps add page <name>')
    expect(files['AGENTS.md']).toContain('{ "route": "/" }')
    expect(files['.gitignore']).toBe('node_modules/\n')
    const plain = PlainStarter.files('acme.roadmap', 'Roadmap')['AGENTS.md']
    expect(plain).toContain('StudioScreen.connect()')
    expect(plain).not.toContain('apps-ui')
  })
})
