import { APP_API_METHOD } from './app-api-request'
import { initialized, rpcFailure, rpcResult, type AppHostContext, type RpcMessage } from './app-bridge'
import { APP_CARD_METHOD } from './app-card'
import { APP_MESSAGE_METHOD } from './app-message'
import { APP_TOOL_METHOD } from './app-tool-call'
import { APP_STATE_METHOD, APP_STATE_REFUSED, appStateOf, type AppStateSlot } from './app-view-state'

/** Studio's answer to one request, from its id and params. */
export type BridgeAnswer = (id: string | number, params: unknown) => object | Promise<object>

/** What Studio offers a screen: what it is told, where its view is kept, if anywhere, and the requests it serves
 *  besides `ui/initialize`, by method. A request it does not serve here is refused, and not offered at start. */
export interface BridgeTools {
  context: AppHostContext
  state?: AppStateSlot
  answers: Partial<Record<string, BridgeAnswer>>
}

const keepState =
  (state: AppStateSlot): BridgeAnswer =>
  (id, params) => {
    const json = appStateOf(params)
    if (json === null) return rpcFailure(id, -32602, APP_STATE_REFUSED)
    state.save(json)
    return rpcResult(id, {})
  }

/** What a screen is told Studio offers it, from what it serves. */
const capabilitiesOf = (served: BridgeTools['answers']) => ({
  ...(served[APP_TOOL_METHOD] ? { serverTools: {} } : {}),
  ...(served[APP_MESSAGE_METHOD] ? { message: {} } : {}),
  studio: {
    request: Boolean(served[APP_API_METHOD]),
    state: Boolean(served[APP_STATE_METHOD]),
    card: Boolean(served[APP_CARD_METHOD]),
  },
})

/** Studio's answer to a screen's request, "not found" for one it does not serve here; none for a notification, which
 *  wants no answer. */
export async function bridgeAnswer(
  message: RpcMessage,
  { context, state, answers }: BridgeTools,
): Promise<object | null> {
  if (message.id === undefined) return null
  const served: BridgeTools['answers'] = { ...answers, ...(state ? { [APP_STATE_METHOD]: keepState(state) } : {}) }
  if (message.method === 'ui/initialize') {
    return initialized(message.id, context, state?.read() ?? null, capabilitiesOf(served))
  }
  const answer = served[message.method ?? '']
  return answer
    ? answer(message.id, message.params)
    : rpcFailure(message.id, -32601, `Studio does not offer ${message.method} here.`)
}
