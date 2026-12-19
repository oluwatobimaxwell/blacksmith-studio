import { APP_API_METHOD } from './app-api-request'
import { initialized, rpcFailure, rpcResult, type AppHostContext, type RpcMessage } from './app-bridge'
import { APP_STATE_METHOD, APP_STATE_REFUSED, appStateOf, type AppStateSlot } from './app-view-state'

/** What a request's handler may use. */
export interface BridgeTools {
  context: AppHostContext
  /** Makes a call to Studio's API for the screen. */
  relay: (id: string | number, params: unknown) => Promise<object>
  /** Where the screen's saved view is kept in this chat. */
  state: AppStateSlot
}

type Handler = (id: string | number, params: unknown, tools: BridgeTools) => object | Promise<object>

/** Each request Studio serves, by its method. */
const HANDLERS: Record<string, Handler> = {
  'ui/initialize': (id, _params, { context, state }) => initialized(id, context, state.read()),
  [APP_API_METHOD]: (id, params, { relay }) => relay(id, params),
  [APP_STATE_METHOD]: (id, params, { state }) => {
    const json = appStateOf(params)
    if (json === null) return rpcFailure(id, -32602, APP_STATE_REFUSED)
    state.save(json)
    return rpcResult(id, {})
  },
}

/** Studio's answer to a screen's request, "not found" for one it does not serve; none for a notification, which wants
 *  no answer. */
export async function bridgeAnswer(message: RpcMessage, tools: BridgeTools): Promise<object | null> {
  if (message.id === undefined) return null
  const handler = HANDLERS[message.method ?? '']
  return handler ? handler(message.id, message.params, tools) : rpcFailure(message.id, -32601, `Studio does not offer ${message.method}.`)
}
