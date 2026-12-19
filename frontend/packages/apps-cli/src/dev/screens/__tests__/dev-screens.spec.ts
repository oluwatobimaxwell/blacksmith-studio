import { rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DevScreens } from '../dev-screens.js'
import { appFolder } from '../../../__tests__/app-folder.js'

const text = (body: string) => Buffer.from(body, 'base64').toString('utf8')

describe('DevScreens', () => {
  let dir: string
  let screens: DevScreens

  beforeEach(async () => {
    dir = await appFolder({
      'manifest.json': '{}',
      'ui/index.html': '<script type="module" src="app.ts"></script>',
      'ui/app.ts': "import { name } from './name'\ndocument.title = name",
      'ui/name.ts': "export const name: string = 'Roadmap'",
      'ui/style.css': 'body { margin: 0 }',
    })
    screens = new DevScreens(dir)
  })

  afterEach(() => rm(dir, { recursive: true, force: true }))

  it('should serve a page with its scripts pointed at the .js they are served as', async () => {
    const page = await screens.answer('ui/index.html')

    expect(page.status).toBe(200)
    expect(page.content_type).toContain('text/html')
    expect(text(page.body)).toBe('<script type="module" src="app.js"></script>')
  })

  it('should bundle a script from its TypeScript source when asked for its .js', async () => {
    await screens.answer('ui/index.html')
    const script = await screens.answer('ui/app.js')

    expect(script.status).toBe(200)
    expect(script.content_type).toContain('javascript')
    expect(text(script.body)).toContain('Roadmap')
  })

  it('should answer a script that fails to bundle with why, not throw', async () => {
    await writeFile(join(dir, 'ui/app.ts'), "import { gone } from './missing'\ndocument.title = gone")

    const script = await screens.answer('ui/app.js')

    expect(script.status).toBe(500)
    expect(text(script.body)).toContain('could not be bundled')
  })

  it('should serve other files as they are', async () => {
    expect(text((await screens.answer('ui/style.css')).body)).toBe('body { margin: 0 }')
  })

  it('should serve nothing outside ui/ and say a missing file is not found', async () => {
    expect((await screens.answer('manifest.json')).status).toBe(404)
    expect((await screens.answer('ui/../manifest.json')).status).toBe(404)
    expect((await screens.answer('ui/gone.png')).status).toBe(404)
  })
})
