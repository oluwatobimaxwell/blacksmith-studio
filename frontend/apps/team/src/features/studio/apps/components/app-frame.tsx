import { Box } from '@chakra-ui/react'
import { useRef } from 'react'
import { useAppBridge } from '../hooks/use-app-bridge'
import { FRAME_FADE_MS } from '../hooks/use-frame-loading'
import type { AppApiTarget } from '../utils/app-api-request'
import type { AppHostContext } from '../utils/app-bridge'
import type { AppStateSlot } from '../utils/app-view-state'
import { APP_FRAME_SANDBOX } from '../utils/app-frame-sandbox'
import { originOf } from '../../utils/origin-of'

interface Props {
  /** The page its tab opens, on the app's own origin. */
  src: string
  title: string
  context: AppHostContext
  /** The app it is, for calls to Studio's API. */
  api: AppApiTarget
  /** Where the view it saves is kept. */
  state: AppStateSlot
  /** Whether it has loaded, so it fades in over its placeholder. */
  isLoaded: boolean
  onLoad: () => void
}

/** An outside app's screen, in a sandboxed frame on its own origin, talking with Studio over the bridge, faded in once
 *  it has loaded. */
export function AppFrame({ src, title, context, api, state, isLoaded, onLoad }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)
  useAppBridge(frame, originOf(src), context, api, state)
  return (
    <Box
      as="iframe"
      ref={frame}
      src={src}
      title={title}
      sandbox={APP_FRAME_SANDBOX}
      referrerPolicy="no-referrer"
      onLoad={onLoad}
      position="relative"
      w="full"
      h="full"
      border="none"
      opacity={isLoaded ? 1 : 0}
      transition={`opacity ${FRAME_FADE_MS}ms ease-out`}
      sx={{ '@media (prefers-reduced-motion: reduce)': { transition: 'none' } }}
    />
  )
}
