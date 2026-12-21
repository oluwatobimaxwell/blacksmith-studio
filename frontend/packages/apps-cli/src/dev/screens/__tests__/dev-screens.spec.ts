import { rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DevScreens } from '../dev-screens.js'
import { appFolder } from '../../../__tests__/app-folder.js'
import { scriptSrcOf } from '../../../__tests__/script-src-of.js'

const text = (body: string) => Buffer.from(body, 'base64').toString('utf8')

describe('DevScreens', () => {
  let dir: string
  let screens: DevScreens

  beforeEach(async () => {
    dir = await appFolder({
      'manifest.json': '{}',
      'ui/index.html': '<html><body><script type="module" src="app.ts"></script></body></html>',
      'ui/app.ts': "import './style.css'\nimport { name } from './name'\ndocument.title = name",
      'ui/style.css': 'body { margin: 0 }',
      'ui/name.ts': "export const name: string = 'Roadmap'",
      'ui/logo.svg': '<svg/>',
    })
    screens = new DevScreens(dir)
  })

  afterEach(() => rm(dir, { recursive: true, force: true }))

  /** The built script the page loads, by its path in the page. */
  const scriptOf = async (page: string) => screens.answer(`ui/${scriptSrcOf(text((await screens.answer(page)).body))}`)

  it('should serve a page built with its script, as an upload builds it', async () => {
    const page = await screens.answer('ui/index.html')

    expect(page.status).toBe(200)
    expect(page.content_type).toContain('text/html')
    expect(text(page.body)).toMatch(/src="\.\/assets\/index-[\w-]+\.js"/)
    const style = /href="\.\/(assets\/[^"]+\.css)"/.exec(text(page.body))?.[1] ?? ''
    expect(text((await screens.answer(`ui/${style}`)).body)).toContain('margin')
    const script = await scriptOf('ui/index.html')
    expect(script.content_type).toContain('javascript')
    expect(text(script.body)).toContain('Roadmap')
  })

  it('should build the screens again once told they changed', async () => {
    await screens.answer('ui/index.html')
    await writeFile(join(dir, 'ui/name.ts'), "export const name: string = 'Timeline'")

    expect(text((await scriptOf('ui/index.html')).body)).toContain('Roadmap')
    screens.changed()
    expect(text((await scriptOf('ui/index.html')).body)).toContain('Timeline')
  })

  it('should answer screens that fail to build with why, not throw', async () => {
    await writeFile(join(dir, 'ui/app.ts'), "import { gone } from './missing'\ndocument.title = gone")

    const page = await screens.answer('ui/index.html')

    expect(page.status).toBe(500)
    expect(text(page.body)).toContain('could not be built')
  })

  it('should serve other files as they are, but not the sources Vite builds', async () => {
    expect(text((await screens.answer('ui/logo.svg')).body)).toBe('<svg/>')
    expect((await screens.answer('ui/app.ts')).status).toBe(404)
  })

  it('should serve nothing outside ui/ and say a missing file is not found', async () => {
    expect((await screens.answer('manifest.json')).status).toBe(404)
    expect((await screens.answer('ui/../manifest.json')).status).toBe(404)
    expect((await screens.answer('ui/gone.png')).status).toBe(404)
  })
})
