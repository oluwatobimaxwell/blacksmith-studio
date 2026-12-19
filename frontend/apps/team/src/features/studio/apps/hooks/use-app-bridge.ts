import { useEffect, useRef, type RefObject } from 'react'
import { useFrameChannel } from '@blacksmith/ui-kit'
import { APP_API_METHOD } from '../utils/app-api-request'
import { contextChanged, isRpcMessage, type RpcMessage } from '../utils/app-bridge'
import type { AppBridgeHost } from '../utils/app-bridge-host'
import { APP_CARD_METHOD, appCardAnswer } from '../utils/app-card'
import { APP_MESSAGE_METHOD } from '../utils/app-message'
import { APP_TOOL_METHOD } from '../utils/app-tool-call'
import { bridgeAnswer } from '../utils/bridge-answer'
import { useAppApiRelay } from './use-app-api-relay'
import { useAppMessage } from './use-app-message'

/** Talks with an app's screen in its frame over MCP Apps messages: answers its requests, makes its calls to Studio's
 *  API and its app's tools for it, and, where the host allows, keeps the view it saves, puts the messages it writes in
 *  the chat's box and takes the card a picker picks; and tells it when its context changes. Messages are read through
 *  the kit's frame channel, so only that frame on the app's own origin is heard, and no faster than the channel's
 *  budget; replies go to that origin alone. With no origin, nothing is said either way. */
export function useAppBridge(frame: RefObject<HTMLIFrameElement | null>, origin: string, host: AppBridgeHost) {
  const { context, api, state, writes, onCard } = host
  const latest = useRef(context)
  latest.current = context
  const serialized = JSON.stringify(context)
  const relay = useAppApiRelay(api, context.studio.projectId)
  const message = useAppMessage(writes)
  const post = (reply: object | null) => reply && origin && frame.current?.contentWindow?.postMessage(reply, origin)

  useFrameChannel(frame, { matches: isRpcMessage, origin }, (data: unknown) => {
    const answers = {
      [APP_API_METHOD]: relay.request,
      [APP_TOOL_METHOD]: relay.callTool,
      [APP_MESSAGE_METHOD]: message,
      [APP_CARD_METHOD]: onCard && appCardAnswer(onCard),
    }
    void bridgeAnswer(data as RpcMessage, { context: latest.current, state, answers }).then(post)
  })

  useEffect(() => {
    if (origin) frame.current?.contentWindow?.postMessage(contextChanged(latest.current), origin)
  }, [frame, origin, serialized])
}
