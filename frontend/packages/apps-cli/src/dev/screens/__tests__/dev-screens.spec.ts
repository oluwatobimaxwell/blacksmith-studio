import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DevScreens } from '../dev-screens.js'
import { ScreenSockets } from '../screen-sockets.js'
import { appFolder } from '../../../__tests__/app-folder.js'
import type { SocketToStudio } from '../../tunnel/tunnel-messages.js'

const SCREENS = 'http://abc.apps.localhost:8011/0.1.1/'
const text = (body: string) => Buffer.from(body, 'base64').toString('utf8')

describe('DevScreens', () => {
  let dir: string
  let screens: DevScreens

  beforeEach(async () => {
    dir = await appFolder({
      'manifest.json': '{}',
      'ui/index.html': '<html><body><script type="module" src="./app.ts"></script></body></html>',
      'ui/app.ts': "import './style.css'\nimport { name } from './name'\ndocument.title = name",
      'ui/style.css': 'body { margin: 0 }',
      'ui/name.ts': "export const name: string = 'Roadmap'",
      'server/secret.ts': "export const key = 'hidden'",
    })
    screens = new DevScreens(dir)
    screens.start(SCREENS)
  })

  afterEach(async () => {
    await screens.stop()
    await rm(dir, { recursive: true, force: true })
  })

  it("should serve a page with Vite's client, based where Studio serves the screens", async () => {
    const page = await screens.answer('ui/index.html', { Accept: 'text/html' })
    expect(page.status).toBe(200)
    expect(text(page.body)).toContain('src="/0.1.1/@vite/client"')
    expect(text(page.body)).toContain('/0.1.1/app.ts')
  })

  it('should serve a script transformed, its imports based at the screens', async () => {
    const app = await screens.answer('ui/app.ts', {})
    expect(app.content_type).toContain('javascript')
    expect(text(app.body)).toContain('/0.1.1/name.ts')
    expect(text((await screens.answer('ui/name.ts', {})).body)).not.toContain(': string')
  })

  it('should pass on what the frame accepts, so a linked stylesheet is served as CSS', async () => {
    expect((await screens.answer('ui/style.css', { Accept: 'text/css' })).content_type).toContain('text/css')
    expect((await screens.answer('ui/style.css', {})).content_type).toContain('javascript')
  })

  it('should serve nothing outside ui/ and the packages', async () => {
    expect((await screens.answer('ui/../server/secret.ts', {})).status).toBe(404)
    expect((await screens.answer(`ui/@fs${join(dir, 'server/secret.ts')}`, {})).status).toBe(403)
  })

  it("should keep Vite's bundled dependencies in the machine's own folder, one per app, never the app's", async () => {
    const cache = await DevScreens.cacheDirOf(dir)

    expect(cache.startsWith(join(tmpdir(), 'blacksmith-apps-vite'))).toBe(true)
    expect(cache.startsWith(dir)).toBe(false)
    expect(await DevScreens.cacheDirOf(dir)).toBe(cache)
  })

  it('should serve nothing before it is started', async () => {
    expect((await new DevScreens(dir).answer('ui/index.html', {})).status).toBe(404)
  })

  it("should relay a frame's socket to the dev server's live updates", async () => {
    const client = text((await screens.answer('ui/@vite/client', {})).body)
    const token = /const wsToken = "([^"]+)"/.exec(client)?.[1]
    const address = await screens.addressOf(`ui/__vite_hmr?token=${token}`, 'ws')
    expect(address).toMatch(/^ws:\/\/127\.0\.0\.1:\d+\/0\.1\.1\/__vite_hmr\?token=/)

    const sent: SocketToStudio[] = []
    const sockets = new ScreenSockets((message) => sent.push(message))
    sockets.open('s1', address ?? '', 'vite-hmr')
    await vi.waitFor(() => expect(sent).toContainEqual({ type: 'socket', id: 's1', data: '{"type":"connected"}' }))
    sockets.close('s1')
    expect(sent.some((message) => message.type === 'socket-close')).toBe(false)
  })
})
