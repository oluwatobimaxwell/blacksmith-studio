import type { StudioKind } from '../types'

/** The MCP Apps version Studio speaks to an app's screens. */
export const APP_BRIDGE_PROTOCOL = '2026-01-26'

/** What a screen is told about where it is open, at start and whenever it changes. */
export interface AppHostContext {
  theme: 'light' | 'dark'
  styles: { variables: Record<string, string> }
  studio: {
    workspaceId: string
    projectId: string
    chat: { kind: StudioKind; id: string }
    /** The branch the chat works on; '' for none. */
    branch: string
    /** The person using it. */
    personId: number | null
  }
}

export interface RpcMessage {
  jsonrpc: '2.0'
  id?: string | number
  method?: string
  params?: unknown
}

/** A JSON-RPC message from a screen, or null for anything else posted to the page. */
export function rpcMessageOf(data: unknown): RpcMessage | null {
  if (!data || typeof data !== 'object') return null
  const message = data as Partial<RpcMessage>
  return message.jsonrpc === '2.0' && typeof message.method === 'string' ? (message as RpcMessage) : null
}

/** Whether a frame's message is JSON-RPC, as the bridge speaks. */
export const isRpcMessage = (data: object) => rpcMessageOf(data) !== null

/** Studio's answer to `ui/initialize`: who it is, what it offers, the screen's context, and the view it last saved
 *  in this chat (null for none). */
export const initialized = (id: string | number, context: AppHostContext, state: unknown) =>
  rpcResult(id, {
    protocolVersion: APP_BRIDGE_PROTOCOL,
    hostInfo: { name: 'Blacksmith Studio', version: '1' },
    hostCapabilities: { studio: { request: true, state: true } },
    hostContext: context,
    studio: { state },
  })

/** The notice a screen gets when its context changes, as when the page turns dark. */
export const contextChanged = (context: AppHostContext) => ({
  jsonrpc: '2.0',
  method: 'ui/notifications/host-context-changed',
  params: context,
})

/** A request's answer, as the bridge sends it back. */
export const rpcResult = (id: string | number, result: unknown) => ({ jsonrpc: '2.0', id, result })

/** A request Studio could not carry out, and why. */
export const rpcFailure = (id: string | number, code: number, message: string) => ({
  jsonrpc: '2.0',
  id,
  error: { code, message },
})
