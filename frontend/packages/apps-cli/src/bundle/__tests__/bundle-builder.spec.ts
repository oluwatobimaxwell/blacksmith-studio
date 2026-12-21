import { rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import JSZip from 'jszip'
import { AppProject } from '../../project/app-project.js'
import { BundleBuilder } from '../bundle-builder.js'
import { CliError } from '../../core/cli-error.js'
import { appFolder } from '../../__tests__/app-folder.js'
import { scriptSrcOf } from '../../__tests__/script-src-of.js'

const FILES: Record<string, string> = {
  'manifest.json': JSON.stringify({ id: 'acme.roadmap', version: '1.2.0', server: { entry: 'server/index.ts' } }),
  'ui/index.html': '<html><body><script type="module" src="app.ts"></script></body></html>',
  'ui/cards/milestone.html': '<html><body><script type="module" src="card.ts"></script></body></html>',
  'ui/cards/card.ts': "import { greeting } from '../greeting'\ndocument.title = greeting('card')",
  'ui/app.ts': "import './style.css'\nimport { greeting } from './greeting'\ndocument.title = greeting('Ada')",
  'ui/logo.svg': '<svg/>',
  'ui/greeting.ts': 'export const greeting = (name: string): string => `Hello, ${name}`',
  'ui/style.css': 'body { margin: 0 }',
  'server/index.ts': "import { port } from './port'\nconsole.log(port)",
  'server/port.ts': 'export const port: number = 8080',
  'skills/plan.md': '# Plan',
  'node_modules/left/index.js': 'nope',
  '.env': 'SECRET=1',
  'package.json': '{}',
  'tsconfig.json': '{}',
  'AGENTS.md': '# Roadmap',
  'docs/notes.md': 'mine',
  'ui/node_modules/x.js': 'nope',
}

describe('BundleBuilder', () => {
  let dir: string

  beforeEach(async () => {
    dir = await appFolder(FILES)
  })

  afterEach(() => rm(dir, { recursive: true, force: true }))

  it("should build the screens with Vite, bundle the backend, and leave out the developer's own files", async () => {
    const bundle = await new BundleBuilder().build(await AppProject.open(dir))

    expect(bundle.name).toBe('acme.roadmap-1.2.0.zip')
    const built = bundle.files.filter((path) => path.startsWith('ui/assets/'))
    expect(bundle.files.filter((path) => !built.includes(path))).toEqual([
      'manifest.json',
      'server/index.js',
      'skills/plan.md',
      'ui/cards/milestone.html',
      'ui/index.html',
      'ui/logo.svg',
      'ui/style.css',
    ])
    expect(built.some((path) => path.endsWith('.css'))).toBe(true)
    const zip = await JSZip.loadAsync(bundle.bytes)
    const page = (await zip.file('ui/index.html')?.async('string')) ?? ''
    expect(await zip.file(`ui/${scriptSrcOf(page)}`)?.async('string')).toContain('Ada')
    expect(await zip.file('ui/cards/milestone.html')?.async('string')).toContain('src="../assets/')
    expect(await zip.file('server/index.js')?.async('string')).toContain('8080')
    expect(JSON.parse((await zip.file('manifest.json')?.async('string')) ?? '{}').server.entry).toBe('server/index.js')
  })

  it('should say why the screens could not be built', async () => {
    await writeFile(join(dir, 'ui/app.ts'), "import './missing'")

    await expect(new BundleBuilder().build(await AppProject.open(dir))).rejects.toThrow(
      /screens could not be built.*missing/s,
    )
  })

  it('should say which backend entry could not be bundled', async () => {
    await writeFile(join(dir, 'server/index.ts'), "import './missing'")

    await expect(new BundleBuilder().build(await AppProject.open(dir))).rejects.toThrow(
      /server\/index\.ts could not be bundled/,
    )
  })

  it('should refuse a folder without a manifest', async () => {
    await expect(AppProject.open(join(dir, 'ui'))).rejects.toThrow(CliError)
  })
})
