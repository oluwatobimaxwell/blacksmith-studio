import ReconnectingWebSocket, { type Options, type UrlProvider } from 'partysocket/ws'
import { ChannelHistory } from './channel-history'
import { PendingReplies } from './pending-replies'
import { CLOSE_UNAUTHENTICATED, readFrame, type ClientRequest, type ServerFrame } from './protocol'
import type { EventType } from './event-type'
import { RealtimeError } from './realtime-error'
import type { ChannelMessage, ChannelState, ConnectionStatus, MessageListener } from './types'

export interface RealtimeClientOptions {
  /** Called on every (re)connect attempt, so a refreshed token is picked up. */
  url: Exclude<UrlProvider, string>
  /** The server refused the token. Call `reauthenticate()` once there is a new one. */
  onUnauthenticated?: () => void
  replyTimeoutMs?: number
  /** How long before a join the server never answered is asked again. */
  joinRetryMs?: number
  /** How often every joined channel is joined again. */
  renewEveryMs?: number
  socketOptions?: Options
}

const JOIN_RETRY_MS = 2_000

/** The server forgets a socket's channels after a while unless they are
 *  renewed, which is what lets it drop the channels of sockets that died
 *  without saying so. */
const RENEW_EVERY_MS = 20 * 60_000

const SOCKET_DEFAULTS: Options = {
  minReconnectionDelay: 500,
  maxReconnectionDelay: 20_000,
  reconnectionDelayGrowFactor: 1.4,
  minUptime: 5_000,
}

/**
 * One socket to `/ws/v2/`, shared by every channel the app listens to.
 *
 * A channel is joined once however many listeners want it, left when
 * the last one goes, and joined again after every reconnect: the
 * server forgets a socket's channels when it drops.
 */
export class RealtimeClient {
  private socket: ReconnectingWebSocket | null = null
  private status: ConnectionStatus = 'idle'
  private readonly listeners = new Map<string, Set<MessageListener>>()
  private readonly channelStates = new Map<string, ChannelState>()
  private readonly changeListeners = new Set<() => void>()
  private readonly replies: PendingReplies
  private readonly history = new ChannelHistory()
  private autoJoined = new Set<string>()
  /** How many times each channel has become joined, so a listener can tell
   *  a join after a lost connection from the first. */
  private readonly joinCounts = new Map<string, number>()
  private renewal: ReturnType<typeof setInterval> | null = null

  constructor(private readonly options: RealtimeClientOptions) {
    this.replies = new PendingReplies(options.replyTimeoutMs ?? 10_000)
  }

  open(): void {
    if (this.socket) return
    const socket = new ReconnectingWebSocket(this.options.url, undefined, {
      ...SOCKET_DEFAULTS,
      ...this.options.socketOptions,
    })
    // Events from a socket this client has since let go of are ignored.
    socket.addEventListener('message', (event) => {
      if (this.socket === socket) this.handleFrame(readFrame(event.data))
    })
    socket.addEventListener('close', (event) => {
      if (this.socket === socket) this.handleClose(event.code)
    })
    this.socket = socket
    this.setStatus('connecting')
    this.renewal ??= setInterval(() => this.renewAll(), this.options.renewEveryMs ?? RENEW_EVERY_MS)
  }

  close(): void {
    const socket = this.socket
    this.socket = null
    if (this.renewal) clearInterval(this.renewal)
    this.renewal = null
    socket?.close()
    this.dropConnection('closed')
  }

  /** Reconnect after the server refused the token. A no-op otherwise. */
  reauthenticate(): void {
    if (this.status !== 'unauthenticated') return
    this.open()
  }

  subscribe(channel: string, listener: MessageListener): () => void {
    let channelListeners = this.listeners.get(channel)
    if (!channelListeners) {
      channelListeners = new Set()
      this.listeners.set(channel, channelListeners)
      this.join(channel)
    }
    channelListeners.add(listener)

    return () => {
      channelListeners.delete(listener)
      if (channelListeners.size > 0 || this.listeners.get(channel) !== channelListeners) return
      this.listeners.delete(channel)
      this.leave(channel)
    }
  }

  send(channel: string, event: EventType, data?: unknown): Promise<void> {
    return this.request({ type: 'send', channel, event, data })
  }

  /** Tells the server the person is here: see `usePresenceBeat`. */
  here(): Promise<void> {
    return this.request({ type: 'here' })
  }

  subscribeChanges = (listener: () => void): (() => void) => {
    this.changeListeners.add(listener)
    return () => {
      this.changeListeners.delete(listener)
    }
  }

  getStatus = (): ConnectionStatus => this.status

  getChannelState = (channel: string): ChannelState => this.channelStates.get(channel) ?? 'idle'

  /** What `channel` has sent of `event` since it was joined, oldest first. */
  getHistory = <TData = unknown>(channel: string, event: EventType): readonly ChannelMessage<TData>[] =>
    this.history.of(channel, event) as readonly ChannelMessage<TData>[]

  /** How many times `channel` has become joined since the client was made. */
  getJoinCount = (channel: string): number => this.joinCounts.get(channel) ?? 0

  private handleFrame(frame: ServerFrame | null): void {
    if (!frame) return
    switch (frame.type) {
      case 'ready':
        this.handleReady(frame.channels)
        return
      case 'ok':
        if (frame.ref) this.replies.resolve(frame.ref)
        return
      case 'error':
        if (frame.ref) this.replies.reject(frame.ref, new RealtimeError('server', frame.detail))
        return
      case 'message':
        this.deliver({
          channel: frame.channel,
          event: frame.event,
          data: frame.data,
          sender: frame.sender,
        })
    }
  }

  private handleReady(autoJoined: string[]): void {
    this.autoJoined = new Set(autoJoined)
    this.setStatus('open')
    for (const channel of this.listeners.keys()) this.join(channel)
  }

  private handleClose(code: number): void {
    if (code !== CLOSE_UNAUTHENTICATED) {
      this.dropConnection('connecting')
      return
    }
    // Retrying a refused token only loops; wait for `reauthenticate()`.
    const socket = this.socket
    this.socket = null
    socket?.close()
    this.dropConnection('unauthenticated')
    this.options.onUnauthenticated?.()
  }

  private dropConnection(status: ConnectionStatus): void {
    this.replies.rejectAll(new RealtimeError('disconnected', 'The connection was lost.'))
    for (const channel of this.listeners.keys()) this.channelStates.set(channel, 'joining')
    this.setStatus(status)
  }

  private join(channel: string): void {
    if (this.status !== 'open') {
      this.setChannelState(channel, 'joining')
      return
    }
    if (this.autoJoined.has(channel)) {
      this.setChannelState(channel, 'joined')
      return
    }
    this.setChannelState(channel, 'joining')
    this.request({ type: 'join', channel }).then(
      () => {
        if (this.listeners.has(channel)) this.setChannelState(channel, 'joined')
      },
      (error: RealtimeError) => {
        if (!this.listeners.has(channel)) return
        if (error.reason === 'server') this.setChannelState(channel, 'denied')
        // Unanswered is not refused. Left alone, the channel would sit
        // joining, and silent, until the page was reloaded.
        if (error.reason === 'timeout')
          setTimeout(() => this.retryJoin(channel), this.options.joinRetryMs ?? JOIN_RETRY_MS)
      },
    )
  }

  private retryJoin(channel: string): void {
    if (this.listeners.has(channel) && this.channelStates.get(channel) === 'joining') this.join(channel)
  }

  /** Joins every listened channel again without changing its state: the
   *  server renews the membership, and nothing on screen moves. */
  private renewAll(): void {
    if (this.status !== 'open') return
    const joined = [...this.listeners.keys()].filter((channel) => this.channelStates.get(channel) === 'joined')
    for (const channel of new Set([...this.autoJoined, ...joined])) {
      this.request({ type: 'join', channel }).catch(() => undefined)
    }
  }

  private leave(channel: string): void {
    this.channelStates.delete(channel)
    this.history.forget(channel)
    this.notify()
    // The server must keep a socket in its own user channel.
    if (this.status !== 'open' || this.autoJoined.has(channel)) return
    this.request({ type: 'leave', channel }).catch(() => undefined)
  }

  private request(payload: ClientRequest): Promise<void> {
    if (this.status !== 'open' || !this.socket) {
      return Promise.reject(new RealtimeError('disconnected', 'Not connected.'))
    }
    const { ref, reply } = this.replies.add()
    this.socket.send(JSON.stringify({ ...payload, ref }))
    return reply
  }

  private deliver(message: ChannelMessage): void {
    this.history.add(message)
    for (const listener of this.listeners.get(message.channel) ?? []) {
      try {
        listener(message)
      } catch (error) {
        console.error('[realtime] a message listener threw', error)
      }
    }
  }

  private setStatus(status: ConnectionStatus): void {
    this.status = status
    this.notify()
  }

  private setChannelState(channel: string, state: ChannelState): void {
    if (this.channelStates.get(channel) === state) return
    this.channelStates.set(channel, state)
    if (state === 'joined') this.joinCounts.set(channel, this.getJoinCount(channel) + 1)
    this.notify()
  }

  private notify(): void {
    for (const listener of this.changeListeners) listener()
  }
}
