import type { RpcMessage } from '../../protocol/rpc'
import type { BridgeWindows } from '../rpc-channel'
import { StudioScreen } from '../studio-screen'

/** Studio's page around a screen, for tests: it keeps what the screen posts, and answers or tells it things. */
export class FakeStudioPage {
  readonly posted: RpcMessage[] = []
  readonly self = new EventTarget()
  readonly parent = { postMessage: (message: RpcMessage) => this.posted.push(message) }
  readonly windows = this as unknown as BridgeWindows

  /** Sends the screen a message, as if from Studio's page or, with `from`, another window. */
  send(data: unknown, from: unknown = this.parent) {
    const event = new Event('message')
    Object.assign(event, { data, source: from })
    this.self.dispatchEvent(event)
  }

  /** Answers the last request the screen posted. */
  answerLast(result: unknown) {
    this.send({ jsonrpc: '2.0', id: this.last.id, result })
  }

  refuseLast(message: string) {
    this.send({ jsonrpc: '2.0', id: this.last.id, error: { code: -32601, message } })
  }

  get last(): RpcMessage {
    return this.posted[this.posted.length - 1]!
  }
}

export const CONTEXT = {
  theme: 'light' as const,
  styles: { variables: { '--color-background-primary': '#fff' } },
  studio: {
    workspaceId: 'w1',
    projectId: 'p1',
    chat: { kind: 'chat' as const, id: 'c1' },
    branch: '',
    personId: 7,
  },
}

/** A screen connected to the page, Studio having answered its start with `state`, keeping its route or not. */
export async function connected(page: FakeStudioPage, state: unknown = null, { route = false } = {}) {
  const connecting = StudioScreen.connect(page.windows)
  page.answerLast({
    hostCapabilities: { studio: { request: true, state: true, route, card: false } },
    hostContext: CONTEXT,
    studio: { state },
  })
  return connecting
}
