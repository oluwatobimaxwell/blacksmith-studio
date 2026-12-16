import { WebSocket as ReconnectingWebSocket } from 'partysocket'
import { buildWsUrl } from '@blacksmith/api'
import { CLOSE_UNAUTHENTICATED, readFrame, type Frame } from './protocol'

interface ConnectionOptions {
  /** Read fresh on every (re)connect rather than captured once — a
   *  socket that outlives its token must not keep presenting it. */
  token: () => string | null
  onFrame: (frame: Frame) => void
  onOpen?: () => void
  /** Called when the server rejects the credential. The provider
   *  refreshes and reconnects once; it does not retry blindly, which
   *  is the infinite loop this replaces. */
  onUnauthenticated?: () => void
}

/**
 * One app socket, with reconnection bought rather than written.
 *
 * `partysocket` owns the retry state machine — exponential backoff,
 * an uptime threshold before a connection counts as stable, and a
 * send buffer that flushes on open. The hand-rolled version had no
 * jitter, no attempt cap, and dropped anything sent while down.
 *
 * What is *not* delegated is close-code handling, because no generic
 * transport can know that 4401 means "your token expired, fix that
 * before trying again" rather than "the network blipped". Retrying it
 * blindly is what left expired sessions reconnecting every 30s
 * forever.
 */
export class RealtimeConnection {
  private socket: ReconnectingWebSocket | null = null
  private readonly options: ConnectionOptions

  constructor(options: ConnectionOptions) {
    this.options = options
  }

  open(): void {
    if (this.socket) return

    this.socket = new ReconnectingWebSocket(
      // A function, not a string: it is called per attempt, so a token
      // refreshed between retries is picked up without rebuilding the
      // socket. The old client captured the token in an effect dep,
      // which tore the connection down on every rotation instead.
      () => buildWsUrl('/ws/', this.options.token() ?? undefined),
      undefined,
      {
        // Jittered by the growth factor, so a fleet of tabs does not
        // retry in lockstep after a deploy.
        minReconnectionDelay: 500,
        maxReconnectionDelay: 20_000,
        reconnectionDelayGrowFactor: 1.4,
        // A connection has to survive this long before its attempt
        // counter resets; without it a socket that dies immediately
        // looks like a fresh success every time.
        minUptime: 5_000,
      },
    )

    this.socket.addEventListener('open', () => this.options.onOpen?.())
    this.socket.addEventListener('message', (event) => {
      const frame = readFrame(event.data)
      // A frame we cannot read is dropped, not thrown: the server
      // sending nonsense must not kill the client that noticed.
      if (frame) this.options.onFrame(frame)
    })
    this.socket.addEventListener('close', (event) => {
      if (event.code === CLOSE_UNAUTHENTICATED) {
        // Stop retrying *this* credential. The provider decides
        // whether a refreshed one is worth another attempt.
        this.socket?.close()
        this.options.onUnauthenticated?.()
      }
    })
  }

  send(payload: unknown): void {
    // Queued by partysocket while down and flushed on open, so a
    // subscribe issued during a reconnect is not silently lost the way
    // the previous client dropped it.
    this.socket?.send(JSON.stringify(payload))
  }

  close(): void {
    // Actually stops reconnecting, unlike the hook this replaces:
    // its `close()` documented "disables reconnect" but only closed
    // the socket, whose own onclose then scheduled the next attempt.
    this.socket?.close()
    this.socket = null
  }
}
