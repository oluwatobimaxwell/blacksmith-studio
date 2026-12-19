import {
  BRIDGE_PROTOCOL,
  BridgeMethod,
  rpcMessageOf,
  rpcResult,
  type HostCapabilities,
  type HostContext,
  type HostInitialized,
} from '@blacksmith/apps-sdk/protocol'

/** Whether a frame's message is a JSON-RPC request or notice, as a screen sends Studio. */
export const isRpcMessage = (data: unknown) => typeof rpcMessageOf(data)?.method === 'string'

/** Studio's answer to `ui/initialize`: who it is, what it offers, the screen's context, and the view it last saved
 *  in this chat (null for none). */
export const initialized = (
  id: string | number,
  context: HostContext,
  state: unknown,
  capabilities: HostCapabilities,
) =>
  rpcResult(id, {
    protocolVersion: BRIDGE_PROTOCOL,
    hostInfo: { name: 'Blacksmith Studio', version: '1' },
    hostCapabilities: capabilities,
    hostContext: context,
    studio: { state },
  } satisfies HostInitialized)

/** The notice a screen gets when its context changes, as when the page turns dark. */
export const contextChanged = (context: HostContext) => ({
  jsonrpc: '2.0',
  method: BridgeMethod.ContextChanged,
  params: context,
})
