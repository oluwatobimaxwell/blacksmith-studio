import { AppProject } from '../../project/app-project.js'
import type { Output } from '../../core/output.js'
import type { SavedSignIn } from '../../studio/api/credentials.js'
import type { AppChange } from '../watch/app-changes.js'
import { AppWatcher } from '../watch/app-watcher.js'
import { DevHello } from './dev-hello.js'
import { DevScreens } from '../screens/dev-screens.js'
import { ScreenSockets } from '../screens/screen-sockets.js'
import { LocalServer } from '../backend/local-server.js'
import { StudioTunnel, type TunnelSocket } from '../tunnel/studio-tunnel.js'
import type { SocketFromStudio, TunnelAnswer, TunnelReady, TunnelRequest } from '../tunnel/tunnel-messages.js'

/** `blacksmith-apps dev` while it runs: the app shown in Studio from this folder, its screens served and its backend
 *  run here, and every save passed on: a screen swaps in place in its open tabs, the backend restarts, and a manifest,
 *  skill or file list change tells Studio of the app again. Ends on Ctrl-C, or when Studio refuses it or another `dev` takes over. */
export class DevSession {
  private readonly tunnel: StudioTunnel
  private readonly watcher: AppWatcher
  private readonly screens: DevScreens
  private readonly sockets: ScreenSockets
  private server: LocalServer
  private finish: (error?: string) => void = () => undefined

  constructor(
    private project: AppProject,
    private readonly saved: SavedSignIn,
    private readonly out: Output,
    open?: (url: string) => TunnelSocket,
  ) {
    this.screens = new DevScreens(project.dir)
    this.server = new LocalServer(project, saved.server, out)
    this.watcher = new AppWatcher(project.dir, (what) => void this.changed(what))
    this.tunnel = new StudioTunnel(
      `${saved.server.replace(/^http/, 'ws').replace(/\/+$/, '')}/ws/apps/dev/`,
      {
        hello: () => DevHello.of(this.project, this.saved.key),
        ready: (ready, isFirst) => this.ready(ready, isFirst),
        request: (request) => this.answer(request),
        socket: (message) => void this.relay(message),
        ended: (why) => this.finish(why),
        dropped: () => this.out.line('Lost Studio. Connecting again...'),
      },
      open,
    )
    this.sockets = new ScreenSockets((message) => this.tunnel.send(message))
  }

  /** Until it ends; with Studio's reason when it ended on Studio's side. */
  run(): Promise<string | undefined> {
    return new Promise((resolve) => {
      const stop = () => this.finish()
      this.finish = (why) => {
        process.off('SIGINT', stop)
        this.watcher.stop()
        this.tunnel.stop()
        this.sockets.closeAll()
        void this.screens.stop()
        this.server.stop()
        resolve(why)
      }
      process.once('SIGINT', stop)
      this.out.line(`Connecting ${this.project.label} to ${this.saved.workspace.name}...`)
      void this.watcher.start().then(() => this.tunnel.connect())
    })
  }

  private ready(ready: TunnelReady, isFirst: boolean): void {
    if (isFirst) {
      this.out.line(`${this.project.label} is running in ${ready.workspace}. Open it: ${ready.page}`)
      this.out.line('Saves show in Studio as you make them. Press Ctrl-C to stop.')
    } else {
      this.out.line('Connected to Studio again.')
      this.tunnel.send({ type: 'changed' })
    }
    this.screens.start(ready.screens)
    void this.server.start(ready.token)
  }

  private answer(request: TunnelRequest): Promise<TunnelAnswer> {
    return request.to === 'screen' ? this.screens.answer(request.path, request.headers) : this.server.forward(request)
  }

  private async relay(message: SocketFromStudio): Promise<void> {
    if (message.type === 'socket') return this.sockets.send(message.id, message.data)
    if (message.type === 'socket-close') return this.sockets.close(message.id)
    const address = await this.screens.addressOf(message.path, 'ws')
    if (address) this.sockets.open(message.id, address, message.protocol)
    else this.tunnel.send({ type: 'socket-close', id: message.id })
  }

  private async changed(what: Set<AppChange>): Promise<void> {
    if (what.has('app')) {
      this.project = await AppProject.open(this.project.dir).catch((error: Error) => {
        this.out.line(error.message)
        return this.project
      })
      // The dev server stays: it reads the same folder, and moves only if Studio's address for the screens does.
      this.server.stop()
      this.sockets.closeAll()
      this.server = new LocalServer(this.project, this.saved.server, this.out)
      this.tunnel.reconnect()
      return
    }
    if (what.has('server')) {
      this.out.line('The backend changed. Restarting it...')
      await this.server.restart()
    }
  }
}
