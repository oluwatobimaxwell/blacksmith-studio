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

interface RpcMessage {
  jsonrpc: '2.0'
  id?: string | number
  method?: string
}

/** A JSON-RPC message from a screen, or null for anything else posted to the page. */
export function rpcMessageOf(data: unknown): RpcMessage | null {
  if (!data || typeof data !== 'object') return null
  const message = data as Partial<RpcMessage>
  return message.jsonrpc === '2.0' && typeof message.method === 'string' ? (message as RpcMessage) : null
}

/** Whether a frame's message is JSON-RPC, as the bridge speaks. */
export const isRpcMessage = (data: object) => rpcMessageOf(data) !== null

/** Studio's answer to a screen's request: its context on `ui/initialize`, "not found" for any request it does not
 *  serve yet; none for a notification, which wants no answer. */
export function bridgeReply(message: RpcMessage, context: AppHostContext) {
  if (message.id === undefined) return null
  if (message.method === 'ui/initialize')
    return {
      jsonrpc: '2.0',
      id: message.id,
      result: {
        protocolVersion: APP_BRIDGE_PROTOCOL,
        hostInfo: { name: 'Blacksmith Studio', version: '1' },
        hostCapabilities: {},
        hostContext: context,
      },
    }
  return {
    jsonrpc: '2.0',
    id: message.id,
    error: { code: -32601, message: `Studio does not offer ${message.method}.` },
  }
}

/** The notice a screen gets when its context changes, as when the page turns dark. */
export const contextChanged = (context: AppHostContext) => ({
  jsonrpc: '2.0',
  method: 'ui/notifications/host-context-changed',
  params: context,
})
