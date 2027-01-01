import { createHash } from 'node:crypto'
import { realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, posix } from 'node:path'
import type { ViteDevServer } from 'vite'
import { ScreenConfig } from '../../project/screen-config.js'
import { TunnelAnswers } from '../tunnel/tunnel-answers.js'
import type { TunnelAnswer } from '../tunnel/tunnel-messages.js'

/** The app's screens served by Vite's dev server here, based where Studio serves them, so a save swaps in place in
 *  open tabs over the websocket Studio relays. Vite reads only `ui/` and the app's packages. */
export class DevScreens {
  private running?: Promise<ViteDevServer>
  private address = ''

  constructor(private readonly dir: string) {}

  /** Starts the server for the screens at `screens`, Studio's address for them; again only when that moved. */
  start(screens: string): void {
    if (screens === this.address) return
    this.address = screens
    void this.stop()
    this.running = this.serve(new URL(screens))
    this.running.catch(() => undefined)
  }

  async stop(): Promise<void> {
    const running = this.running
    this.running = undefined
    await (await running?.catch(() => undefined))?.close()
  }

  /** Where the dev server answers `asked`, a path under `ui/` with any query, over `http` or `ws`; undefined outside
   *  `ui/` or while it is not running. */
  async addressOf(asked: string, scheme: 'http' | 'ws' = 'http'): Promise<string | undefined> {
    const [path = '', query] = asked.split(/\?(.*)/s)
    const inside = posix.normalize(path)
    if (!inside.startsWith('ui/') || !this.running) return undefined
    const server = await this.running.catch(() => undefined)
    const local = server?.resolvedUrls?.local[0]
    if (!local) return undefined
    const url = new URL(inside.slice('ui/'.length) + (query ? `?${query}` : ''), local)
    url.protocol = `${scheme}:`
    return url.href
  }

  /** `headers` are those of the frame's request Studio passes on, which Vite reads. */
  async answer(asked: string, headers: Record<string, string>): Promise<TunnelAnswer> {
    const address = await this.addressOf(asked)
    if (!address) return TunnelAnswers.text(404, 'Not found.')
    try {
      return await TunnelAnswers.of(await fetch(address, { headers }))
    } catch {
      return TunnelAnswers.text(502, 'The screens are not being served: see the terminal.')
    }
  }

  /** Where Vite keeps the dependencies it bundles for the screens: a folder of the machine's own, one per app folder,
   *  as the app's `node_modules` may be a link into a shared install no one may write to. */
  static async cacheDirOf(dir: string): Promise<string> {
    const digest = createHash('sha256')
      .update(await realpath(dir))
      .digest('hex')
      .slice(0, 16)
    return join(tmpdir(), 'blacksmith-apps-vite', digest)
  }

  private async serve(screens: URL): Promise<ViteDevServer> {
    const { createServer } = await import('vite')
    const config = await ScreenConfig.of(this.dir)
    const ui = config.root ?? ''
    const secure = screens.protocol === 'https:'
    const server = await createServer({
      ...config,
      base: screens.pathname,
      cacheDir: await DevScreens.cacheDirOf(this.dir),
      server: {
        host: '127.0.0.1',
        fs: { strict: true, allow: [ui, join(ui, '..', 'node_modules')] },
        // The frame reaches the live updates where it got the page, on Studio's apps domain, which relays them here.
        hmr: {
          protocol: secure ? 'wss' : 'ws',
          host: screens.hostname,
          clientPort: Number(screens.port) || (secure ? 443 : 80),
          path: '__vite_hmr',
        },
      },
    })
    await server.listen()
    return server
  }
}
