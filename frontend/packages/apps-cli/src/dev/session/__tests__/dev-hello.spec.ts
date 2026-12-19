import { rm } from 'node:fs/promises'
import { AppProject } from '../../../project/app-project.js'
import { DevHello } from '../dev-hello.js'
import { appFolder } from '../../../__tests__/app-folder.js'

const MANIFEST = {
  id: 'acme.roadmap',
  version: '1.2.0',
  server: { entry: 'server/index.ts' },
  adds: { skills: [{ name: 'plan', description: 'Plans.', file: 'skills/plan.md' }] },
}

describe('DevHello', () => {
  let dir: string

  beforeEach(async () => {
    dir = await appFolder({
      'manifest.json': JSON.stringify(MANIFEST),
      'ui/index.html': '<script type="module" src="app.ts"></script>',
      'ui/app.ts': 'export {}',
      'ui/style.css': '',
      'server/index.ts': 'export {}',
      'server/port.ts': 'export {}',
      'skills/plan.md': '# Plan the quarter',
      'node_modules/left/index.js': '',
    })
  })

  afterEach(() => rm(dir, { recursive: true, force: true }))

  it('should say the app as its bundle would carry it, with its skills text', async () => {
    const hello = await DevHello.of(await AppProject.open(dir), 'bsk_key')

    expect(hello.key).toBe('bsk_key')
    expect(hello.manifest.server).toEqual({ entry: 'server/index.js' })
    expect(hello.files).toEqual(['server/index.js', 'skills/plan.md', 'ui/app.js', 'ui/index.html', 'ui/style.css'])
    expect(hello.skills).toEqual({ 'skills/plan.md': '# Plan the quarter' })
  })
})
