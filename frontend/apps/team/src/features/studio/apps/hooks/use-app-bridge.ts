import { useEffect, useRef, type RefObject } from 'react'
import { useFrameChannel } from '@blacksmith/ui-kit'
import { bridgeReply, contextChanged, isRpcMessage, rpcMessageOf, type AppHostContext } from '../utils/app-bridge'

/** Talks with an app's screen in its frame over MCP Apps messages: answers its requests, and tells it when its context
 *  changes. Messages are read through the kit's frame channel, so only that frame on the app's own origin is heard, and
 *  no faster than the channel's budget; replies go to that origin alone. With no origin, nothing is said either way. */
export function useAppBridge(frame: RefObject<HTMLIFrameElement | null>, origin: string, context: AppHostContext) {
  const latest = useRef(context)
  latest.current = context
  const serialized = JSON.stringify(context)

  useFrameChannel(frame, { matches: isRpcMessage, origin }, (data: unknown) => {
    const message = rpcMessageOf(data)
    const reply = message && bridgeReply(message, latest.current)
    if (origin && reply) frame.current?.contentWindow?.postMessage(reply, origin)
  })

  useEffect(() => {
    if (origin) frame.current?.contentWindow?.postMessage(contextChanged(latest.current), origin)
  }, [frame, origin, serialized])
}
