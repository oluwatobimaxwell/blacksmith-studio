import { Box } from '@chakra-ui/react'
import { useRef } from 'react'
import { useAppBridge } from '../hooks/use-app-bridge'
import type { AppBridgeHost } from '../utils/app-bridge-host'
import { APP_FRAME_SANDBOX } from '../utils/app-frame-sandbox'
import { FRAME_FADE_TRANSITION } from '../utils/frame-fade'
import { originOf } from '../../utils/origin-of'

interface Props {
  /** The page its tab opens, on the app's own origin. */
  src: string
  title: string
  /** What it is told, the app it is, and where its view and messages go. */
  host: AppBridgeHost
  /** Whether it has loaded, so it fades in over its placeholder. */
  isLoaded: boolean
  onLoad: () => void
}

/** An outside app's screen, in a sandboxed frame on its own origin, talking with Studio over the bridge, faded in once
 *  it has loaded. */
export function AppFrame({ src, title, host, isLoaded, onLoad }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)
  useAppBridge(frame, originOf(src), host)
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
      transition={FRAME_FADE_TRANSITION}
      sx={{ '@media (prefers-reduced-motion: reduce)': { transition: 'none' } }}
    />
  )
}
