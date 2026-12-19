import { Box } from '@chakra-ui/react'
import { useRef } from 'react'
import { useAppBridge } from '../hooks/use-app-bridge'
import type { AppApiTarget } from '../utils/app-api-request'
import type { AppHostContext } from '../utils/app-bridge'
import { APP_FRAME_SANDBOX } from '../utils/app-frame-sandbox'
import { originOf } from '../../utils/origin-of'

interface Props {
  /** The page its tab opens, on the app's own origin. */
  src: string
  title: string
  context: AppHostContext
  /** The app it is, for calls to Studio's API. */
  api: AppApiTarget
}

/** An outside app's screen, in a sandboxed frame on its own origin, talking with Studio over the bridge. */
export function AppFrame({ src, title, context, api }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)
  useAppBridge(frame, originOf(src), context, api)
  return (
    <Box
      as="iframe"
      ref={frame}
      src={src}
      title={title}
      sandbox={APP_FRAME_SANDBOX}
      referrerPolicy="no-referrer"
      w="full"
      h="full"
      border="none"
      bg="surface.paper"
    />
  )
}
