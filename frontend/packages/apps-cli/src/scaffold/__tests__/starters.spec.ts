import { PlainStarter } from '../plain-starter'
import { ReactStarter } from '../react-starter'

describe('starters', () => {
  it('should start a React app that mounts with renderApp and reads with a hook', () => {
    const files = ReactStarter.files('acme.roadmap', 'Roadmap')

    expect(Object.keys(files).sort()).toEqual([
      'manifest.json',
      'package.json',
      'server/index.ts',
      'tsconfig.json',
      'ui/app.tsx',
      'ui/index.html',
      'ui/main.tsx',
    ])
    expect(JSON.parse(files['manifest.json']!).server.entry).toBe('server/index.ts')
    expect(files['ui/main.tsx']).toContain('renderApp(App)')
    expect(files['ui/app.tsx']).toContain('studio.useGetTickets(')
    expect(JSON.parse(files['package.json']!).dependencies).toHaveProperty('@blacksmith/apps-react')
  })

  it('should start a plain app with no framework', () => {
    const files = PlainStarter.files('acme.roadmap', 'Roadmap')

    expect(files['ui/app.js']).toContain('studio.getTickets()')
    expect(JSON.parse(files['package.json']!).dependencies).toEqual({ '@blacksmith/apps-sdk': '^0.1.0' })
  })
})
