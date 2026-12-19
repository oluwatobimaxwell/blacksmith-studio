import type { StudioTransport } from '../api/studio-transport.js'
import type { ApiRequest } from '../protocol/bridge-calls.js'
import { BridgeMethod } from '../protocol/bridge-method.js'
import { StudioError } from '../protocol/studio-error.js'
import type { RpcChannel } from './rpc-channel.js'

/** Studio's answer to one API call over the bridge: its status and its JSON. */
interface ApiAnswer {
  status: number
  body: unknown
}

/** A screen's calls to Studio's API, over the bridge: Studio makes each as the person using the screen. */
export function bridgeTransport(channel: RpcChannel): StudioTransport {
  return async (method, path, body) => {
    const answer = await channel.request<ApiAnswer>(BridgeMethod.Request, { method, path, body } satisfies ApiRequest)
    if (answer.status >= 400) throw new StudioError(answer.status, answer.body)
    return answer.body
  }
}
