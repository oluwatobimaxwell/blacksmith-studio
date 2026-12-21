import {
  BridgeMethod,
  RpcErrorCode,
  rpcFailure,
  rpcResult,
  type HostCapabilities,
  type HostContext,
  type RpcMessage,
} from '@blacksmith/apps-sdk/protocol'
import { initialized } from './app-bridge'
import { APP_STATE_REFUSED, appStateOf, type AppStateSlot } from './app-view-state'

/** Studio's answer to one request, from its id and params. */
export type BridgeAnswer = (id: string | number, params: unknown) => object | Promise<object>

/** What Studio offers a screen: what it is told, where its view is kept, if anywhere, and the requests it serves
 *  besides `ui/initialize`, by method. A request it does not serve here is refused, and not offered at start. */
export interface BridgeTools {
  context: HostContext
  state?: AppStateSlot
  answers: Partial<Record<string, BridgeAnswer>>
  /** Studio's script for picking an element on the screen, offered where the person can edit the app. */
  pickScript?: string
}

const keepState =
  (state: AppStateSlot): BridgeAnswer =>
  (id, params) => {
    const json = appStateOf(params)
    if (json === null) return rpcFailure(id, RpcErrorCode.InvalidParams, APP_STATE_REFUSED)
    state.save(json)
    return rpcResult(id, {})
  }

/** What a screen is told Studio offers it, from what it serves. */
const capabilitiesOf = (served: BridgeTools['answers'], pickScript: string | undefined): HostCapabilities => ({
  ...(served[BridgeMethod.CallTool] ? { serverTools: {} } : {}),
  ...(served[BridgeMethod.Message] ? { message: {} } : {}),
  studio: {
    request: Boolean(served[BridgeMethod.Request]),
    state: Boolean(served[BridgeMethod.SaveState]),
    card: Boolean(served[BridgeMethod.PickCard]),
    ...(pickScript ? { pick: pickScript } : {}),
  },
})

/** Studio's answer to a screen's request, "not found" for one it does not serve here; none for a notification, which
 *  wants no answer. */
export async function bridgeAnswer(
  message: RpcMessage,
  { context, state, answers, pickScript }: BridgeTools,
): Promise<object | null> {
  if (message.id === undefined) return null
  const served: BridgeTools['answers'] = {
    ...answers,
    ...(state ? { [BridgeMethod.SaveState]: keepState(state) } : {}),
  }
  if (message.method === BridgeMethod.Initialize) {
    return initialized(message.id, context, state?.read() ?? null, capabilitiesOf(served, pickScript))
  }
  const answer = served[message.method ?? '']
  return answer
    ? answer(message.id, message.params)
    : rpcFailure(message.id, RpcErrorCode.MethodNotFound, `Studio does not offer ${message.method} here.`)
}
