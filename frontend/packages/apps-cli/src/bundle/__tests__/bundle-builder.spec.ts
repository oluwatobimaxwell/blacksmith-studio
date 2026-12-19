import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import JSZip from 'jszip'
import { AppProject } from '../../project/app-project.js'
import { BundleBuilder } from '../bundle-builder.js'
import { CliError } from '../../core/cli-error.js'

const FILES: Record<string, string> = {
  'manifest.json': JSON.stringify({ id: 'acme.roadmap', version: '1.2.0', server: { entry: 'server/index.ts' } }),
  'ui/index.html': '<script type="module" src="app.ts"></script>',
  'ui/app.ts': "import { greeting } from './greeting'\ndocument.title = greeting('Ada')",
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
    dir = await mkdtemp(join(tmpdir(), 'apps-cli-'))
    for (const [path, text] of Object.entries(FILES)) {
      await mkdir(dirname(join(dir, path)), { recursive: true })
      await writeFile(join(dir, path), text)
    }
  })

  afterEach(() => rm(dir, { recursive: true, force: true }))

  it("should bundle each page's scripts and the backend, and leave out the developer's own files", async () => {
    const bundle = await new BundleBuilder().build(await AppProject.open(dir))

    expect(bundle.name).toBe('acme.roadmap-1.2.0.zip')
    expect(bundle.files).toEqual([
      'manifest.json',
      'server/index.js',
      'skills/plan.md',
      'ui/app.js',
      'ui/index.html',
      'ui/style.css',
    ])
    const zip = await JSZip.loadAsync(bundle.bytes)
    expect(await zip.file('ui/app.js')?.async('string')).toContain('Hello, ')
    expect(await zip.file('ui/index.html')?.async('string')).toContain('src="app.js"')
    expect(await zip.file('server/index.js')?.async('string')).toContain('8080')
    expect(JSON.parse((await zip.file('manifest.json')?.async('string')) ?? '{}').server.entry).toBe('server/index.js')
  })

  it('should say which script could not be bundled', async () => {
    await writeFile(join(dir, 'ui/app.ts'), "import './missing'")

    await expect(new BundleBuilder().build(await AppProject.open(dir))).rejects.toThrow(
      /ui\/app\.ts could not be bundled/,
    )
  })

  it('should refuse a folder without a manifest', async () => {
    await expect(AppProject.open(join(dir, 'ui'))).rejects.toThrow(CliError)
  })
})
