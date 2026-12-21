import type { Hello } from '../session/dev-hello.js'
import { answerParts } from './answer-parts.js'
import type { FromStudio, SocketFromStudio, TunnelAnswer, TunnelReady, TunnelRequest } from './tunnel-messages.js'

/** What Studio closes the socket with when it will not take the CLI back on its own. */
const REFUSED = 4400
const REPLACED = 4409
const FIRST_WAIT_MS = 1000
const LONGEST_WAIT_MS = 10_000

export interface TunnelSocket {
  send(data: string): void
  close(code?: number): void
  onopen: (() => void) | null
  onmessage: ((event: { data: unknown }) => void) | null
  onclose: ((event: { code: number }) => void) | null
}

export interface TunnelHandlers {
  /** Read afresh on every connect, as the app may have changed. */
  hello(): Promise<Hello>
  ready(ready: TunnelReady, isFirst: boolean): void
  request(request: TunnelRequest): Promise<TunnelAnswer>
  socket(message: SocketFromStudio): void
  /** Studio will not take it: refused (with why) or replaced by another `dev`. */
  ended(why: string): void
  /** Lost Studio, and trying again. */
  dropped(): void
}

/** The CLI's websocket to Studio: it says hello, answers Studio's requests, and when Studio goes away, as when it
 *  restarts, connects again, waiting longer each time. */
export class StudioTunnel {
  private socket: TunnelSocket | null = null
  private wait = FIRST_WAIT_MS
  private readied = false
  private stopped = false
  private timer: ReturnType<typeof setTimeout> | null = null

  constructor(
    private readonly url: string,
    private readonly handlers: TunnelHandlers,
    private readonly open: (url: string) => TunnelSocket = (url) => new WebSocket(url) as unknown as TunnelSocket,
  ) {}

  connect(): void {
    const socket = this.open(this.url)
    this.socket = socket
    socket.onopen = () => void this.handlers.hello().then((hello) => socket.send(JSON.stringify(hello)))
    socket.onmessage = (event) => {
      if (socket === this.socket) void this.received(JSON.parse(String(event.data)) as FromStudio)
    }
    socket.onclose = ({ code }) => this.closed(socket, code)
  }

  /** As when the app's manifest or files changed: hello again on a fresh connection. */
  reconnect(): void {
    const old = this.socket
    this.socket = null
    old?.close(1000)
    this.connect()
  }

  send(message: object): void {
    this.socket?.send(JSON.stringify(message))
  }

  stop(): void {
    this.stopped = true
    if (this.timer) clearTimeout(this.timer)
    this.socket?.close(1000)
  }

  private async received(message: FromStudio): Promise<void> {
    if (message.type === 'ready') {
      this.wait = FIRST_WAIT_MS
      this.handlers.ready(message, !this.readied)
      this.readied = true
    } else if (message.type === 'request') {
      const answer = await this.handlers.request(message)
      for (const part of answerParts(message.id, answer)) this.send(part)
    } else if (message.type === 'socket-open' || message.type === 'socket' || message.type === 'socket-close') {
      this.handlers.socket(message)
    } else if (message.type === 'refused') {
      this.stopped = true
      this.handlers.ended(message.detail)
    } else if (message.type === 'replaced') {
      this.stopped = true
      this.handlers.ended('Another `blacksmith-apps dev` of this app took over in this workspace.')
    }
  }

  private closed(socket: TunnelSocket, code: number): void {
    if (socket !== this.socket || this.stopped) return
    if (code === REFUSED || code === REPLACED) return
    this.socket = null
    this.handlers.dropped()
    this.timer = setTimeout(() => this.connect(), this.wait)
    this.wait = Math.min(this.wait * 2, LONGEST_WAIT_MS)
  }
}
