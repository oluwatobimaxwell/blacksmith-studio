import { rpcMessageOf, rpcNotice, type RpcMessage } from '../protocol/rpc.js'
import { StudioRefused } from './studio-refused.js'
import { postToStudio } from './post-to-studio.js'

/** The two windows the bridge runs between: the screen's own, and Studio's page around it. */
export interface BridgeWindows {
  self: Pick<Window, 'addEventListener' | 'removeEventListener'>
  parent: Pick<Window, 'postMessage'>
}

type Waiting = { resolve: (result: unknown) => void; reject: (error: Error) => void }

/** JSON-RPC over `postMessage` to Studio's page: requests wait for their answer by id; notifications from Studio go
 *  to whoever listens for their method. Messages from any other window are ignored. */
export class RpcChannel {
  private nextId = 1
  private readonly waiting = new Map<string | number, Waiting>()
  private readonly listeners = new Map<string, Set<(params: unknown) => void>>()

  constructor(private readonly windows: BridgeWindows) {
    windows.self.addEventListener('message', this.receive)
  }

  request<T>(method: string, params: unknown = {}): Promise<T> {
    const id = this.nextId++
    return new Promise<T>((resolve, reject) => {
      this.waiting.set(id, { resolve: resolve as Waiting['resolve'], reject })
      this.post({ jsonrpc: '2.0', id, method, params })
    })
  }

  notify(method: string, params: unknown = {}) {
    this.post(rpcNotice(method, params))
  }

  /** Calls `listener` with each notification of `method`; the function it gives stops that. */
  on(method: string, listener: (params: unknown) => void): () => void {
    const listening = this.listeners.get(method) ?? new Set()
    listening.add(listener)
    this.listeners.set(method, listening)
    return () => listening.delete(listener)
  }

  close() {
    this.windows.self.removeEventListener('message', this.receive)
    this.waiting.forEach(({ reject }) => reject(new Error('The bridge to Studio was closed.')))
    this.waiting.clear()
  }

  private post(message: RpcMessage) {
    postToStudio(this.windows.parent, message)
  }

  private readonly receive = (event: Event) => {
    const { source, data } = event as MessageEvent
    if (source !== this.windows.parent) return
    const message = rpcMessageOf(data)
    if (!message) return
    if (message.id !== undefined && !message.method) return this.answered(message)
    if (message.method) this.listeners.get(message.method)?.forEach((listener) => listener(message.params))
  }

  private answered({ id, result, error }: RpcMessage) {
    const waiting = this.waiting.get(id!)
    if (!waiting) return
    this.waiting.delete(id!)
    if (error) waiting.reject(new StudioRefused(error))
    else waiting.resolve(result)
  }
}
