import { useEffect, useRef, type RefObject } from 'react'
import { useFrameChannel } from '@blacksmith/ui-kit'
import type { AppApiTarget } from '../utils/app-api-request'
import { contextChanged, isRpcMessage, type AppHostContext, type RpcMessage } from '../utils/app-bridge'
import { bridgeAnswer } from '../utils/bridge-answer'
import type { AppStateSlot } from '../utils/app-view-state'
import { useAppApiRelay } from './use-app-api-relay'

/** Talks with an app's screen in its frame over MCP Apps messages: answers its requests, makes its calls to Studio's
 *  API for it, keeps the view it saves, and tells it when its context changes. Messages are read through the kit's
 *  frame channel, so only that frame on the app's own origin is heard, and no faster than the channel's budget;
 *  replies go to that origin alone. With no origin, nothing is said either way. */
export function useAppBridge(
  frame: RefObject<HTMLIFrameElement | null>,
  origin: string,
  context: AppHostContext,
  api: AppApiTarget,
  state: AppStateSlot,
) {
  const latest = useRef(context)
  latest.current = context
  const serialized = JSON.stringify(context)
  const relay = useAppApiRelay(api, context.studio.projectId)
  const post = (reply: object | null) => reply && origin && frame.current?.contentWindow?.postMessage(reply, origin)

  useFrameChannel(frame, { matches: isRpcMessage, origin }, (data: unknown) => {
    void bridgeAnswer(data as RpcMessage, { context: latest.current, relay, state }).then(post)
  })

  useEffect(() => {
    if (origin) frame.current?.contentWindow?.postMessage(contextChanged(latest.current), origin)
  }, [frame, origin, serialized])
}
