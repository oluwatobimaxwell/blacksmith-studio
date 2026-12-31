import { BridgeMethod, type RpcMessage } from '@blacksmith/apps-sdk/protocol'
import { useEffect, useRef, type RefObject } from 'react'
import { useFrameChannel } from '@blacksmith/ui-kit'
import { contextChanged, isRpcMessage } from '../utils/app-bridge'
import type { AppBridgeHost } from '../utils/app-bridge-host'
import { hearNotice, type AppScreenNotices } from '../utils/app-screen-notices'
import { appCardAnswer } from '../utils/app-card'
import { bridgeAnswer } from '../utils/bridge-answer'
import { useAppApiRelay } from './use-app-api-relay'
import { postToFrame } from '../utils/post-to-frame'
import { useAppMessage } from './use-app-message'

/** Talks with an app's screen in its frame over MCP Apps messages: answers its requests, makes its calls to Studio's
 *  API and its app's tools for it, and, where the host allows, keeps the view it saves, puts the messages it writes in
 *  the chat's box and takes the card a picker picks, and hears its notices: an overlay opening, a crash, an error its boundary caught; and tells it when its context changes. Messages are read through
 *  the kit's frame channel, so only that frame on the app's own origin is heard, and no faster than the channel's
 *  budget; replies go to that origin alone. With no origin, nothing is said either way. */
export function useAppBridge(
  frame: RefObject<HTMLIFrameElement | null>,
  origin: string,
  host: AppBridgeHost,
  notices: AppScreenNotices,
) {
  const { context, api, state, writes, onCard, pickScript, keepRoute } = host
  const latest = useRef(context)
  latest.current = context
  const serialized = JSON.stringify(context)
  const relay = useAppApiRelay(api, context.studio.projectId)
  const message = useAppMessage(writes)
  const post = (reply: object | null) => postToFrame(frame, origin, reply)

  useFrameChannel(frame, { matches: isRpcMessage, origin }, (data: unknown) => {
    const said = data as RpcMessage
    if (said.id === undefined) return hearNotice(said, notices)
    const answers = {
      [BridgeMethod.Request]: relay.request,
      [BridgeMethod.CallTool]: relay.callTool,
      [BridgeMethod.Message]: message,
      [BridgeMethod.PickCard]: onCard && appCardAnswer(onCard),
    }
    void bridgeAnswer(said, { context: latest.current, state, keepRoute, answers, pickScript }).then(post)
  })

  useEffect(() => {
    postToFrame(frame, origin, contextChanged(latest.current))
  }, [frame, origin, serialized])
}
