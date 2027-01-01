import { Box } from '@chakra-ui/react'
import { useRef, type RefObject } from 'react'
import type { AppScreenError } from '@blacksmith/apps-sdk/protocol'
import { useAppBridge } from '../hooks/use-app-bridge'
import { useAppOverlay } from '../hooks/use-app-overlay'
import type { AppBridgeHost } from '../utils/app-bridge-host'
import { APP_FRAME_SANDBOX } from '../utils/app-frame-sandbox'
import { FRAME_FADE_TRANSITION } from '../utils/frame-fade'
import { originOf } from '../../utils/origin-of'
import { AppOverlayShade } from './app-overlay-shade'

interface Props {
  /** The page its tab opens, on the app's own origin. */
  src: string
  title: string
  /** What it is told, the app it is, and where its view and messages go. */
  host: AppBridgeHost
  /** Whether it has loaded, so it fades in over its placeholder. */
  isLoaded: boolean
  onLoad: () => void
  /** Who hears its crash, and an error its boundary caught. */
  onError: (error: AppScreenError) => void
  /** The frame, for one who picks elements on the screen too; its own otherwise. */
  frameRef?: RefObject<HTMLIFrameElement | null>
}

/** An outside app's screen, in a sandboxed frame on its own origin, talking with Studio over the bridge, faded in once
 *  it has loaded; while it has a drawer or dialog open, the rest of Studio's window is dimmed in the same shade, and the
 *  frame rises over what Studio draws on it. */
export function AppFrame({ src, title, host, isLoaded, onLoad, onError, frameRef }: Props) {
  const own = useRef<HTMLIFrameElement>(null)
  const frame = frameRef ?? own
  const origin = originOf(src)
  const shade = useAppOverlay(frame, origin)
  useAppBridge(frame, origin, host, { onOverlay: shade.onOverlay, onError })
  return (
    <>
      <Box
        as="iframe"
        ref={frame}
        src={src}
        title={title}
        sandbox={APP_FRAME_SANDBOX}
        referrerPolicy="no-referrer"
        onLoad={onLoad}
        position="relative"
        // Above what Studio draws over the frame (its bars, the agent's frame) while the app's overlay is up, so the
        // app's own shade covers them; the rest of the window is under Studio's.
        zIndex={shade.isOpen ? 'modal' : undefined}
        w="full"
        h="full"
        border="none"
        opacity={isLoaded ? 1 : 0}
        transition={FRAME_FADE_TRANSITION}
        sx={{ '@media (prefers-reduced-motion: reduce)': { transition: 'none' } }}
      />
      <AppOverlayShade shade={shade.shade} onDismiss={shade.dismiss} />
    </>
  )
}
