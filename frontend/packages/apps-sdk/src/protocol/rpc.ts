/** A JSON-RPC 2.0 message, as the bridge and Studio's tool calls speak. */
export interface RpcMessage {
  jsonrpc: '2.0'
  id?: string | number
  method?: string
  params?: unknown
  result?: unknown
  error?: RpcError
}

export interface RpcError {
  code: number
  message: string
}

/** A JSON-RPC message, or null for anything else. */
export function rpcMessageOf(data: unknown): RpcMessage | null {
  return data && typeof data === 'object' && (data as RpcMessage).jsonrpc === '2.0' ? (data as RpcMessage) : null
}

/** The JSON-RPC error codes the bridge and tool calls use. */
export const RpcErrorCode = {
  MethodNotFound: -32601,
  InvalidParams: -32602,
  /** The call was made but failed, as when Studio's API refused it. */
  Failed: -32000,
} as const

/** A notice, which wants no answer. */
export const rpcNotice = (method: string, params: unknown = {}): RpcMessage => ({ jsonrpc: '2.0', method, params })

/** A request's answer. */
export const rpcResult = (id: RpcMessage['id'], result: unknown): RpcMessage => ({ jsonrpc: '2.0', id, result })

/** A request that could not be carried out, and why. */
export const rpcFailure = (id: RpcMessage['id'], code: number, message: string): RpcMessage => ({
  jsonrpc: '2.0',
  id,
  error: { code, message },
})
