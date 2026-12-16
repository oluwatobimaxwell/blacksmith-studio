import { RealtimeClient } from '../realtime-client'

interface SentFrame {
  type: string
  ref: string
  channel: string
  event?: string
  data?: unknown
}

/** A socket the test plays the server for. */
export class FakeWebSocket extends EventTarget {
  static instances: FakeWebSocket[] = []

  static latest(): FakeWebSocket {
    const socket = FakeWebSocket.instances[FakeWebSocket.instances.length - 1]
    if (!socket) throw new Error('no socket opened yet')
    return socket
  }

  readyState = 0
  binaryType = 'blob'
  readonly sent: SentFrame[] = []

  constructor(readonly url: string) {
    super()
    FakeWebSocket.instances.push(this)
  }

  send(data: string): void {
    this.sent.push(JSON.parse(data) as SentFrame)
  }

  close(code = 1000): void {
    if (this.readyState === 3) return
    this.readyState = 3
    this.dispatchEvent(Object.assign(new Event('close'), { code, reason: '', wasClean: true }))
  }

  accept(channels: string[] = ['user:7']): void {
    this.readyState = 1
    this.dispatchEvent(new Event('open'))
    this.push({ type: 'ready', channels })
  }

  push(frame: unknown): void {
    this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(frame) }))
  }

  /** Answer the most recent request of `type`. */
  reply(type: string, answer: { ok: true } | { detail: string } = { ok: true }): void {
    const request = [...this.sent].reverse().find((frame) => frame.type === type)
    if (!request) throw new Error(`no ${type} request to answer`)
    this.push(
      'ok' in answer
        ? { type: 'ok', ref: request.ref, channel: request.channel }
        : { type: 'error', ref: request.ref, channel: request.channel, detail: answer.detail },
    )
  }

  drop(code = 1006): void {
    this.readyState = 3
    this.dispatchEvent(Object.assign(new Event('close'), { code, reason: '', wasClean: false }))
  }

  requests(type: string): SentFrame[] {
    return this.sent.filter((frame) => frame.type === type)
  }
}

export function createTestClient(
  overrides: {
    onUnauthenticated?: () => void
    replyTimeoutMs?: number
    joinRetryMs?: number
    renewEveryMs?: number
  } = {},
) {
  return new RealtimeClient({
    url: () => 'ws://test/ws/v2/?token=jwt',
    socketOptions: {
      WebSocket: FakeWebSocket,
      minReconnectionDelay: 1,
      maxReconnectionDelay: 5,
      minUptime: 1,
    },
    ...overrides,
  })
}
