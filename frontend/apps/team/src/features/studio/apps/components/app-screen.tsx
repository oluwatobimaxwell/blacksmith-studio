import { Box } from '@chakra-ui/react'
import type { RefObject } from 'react'
import type { AppBridgeHost } from '../utils/app-bridge-host'
import type { AppIdentity } from '../utils/app-identity'
import { useFrameLoading } from '../hooks/use-frame-loading'
import { AppFrame } from './app-frame'
import { AppFrameSkeleton } from './app-frame-skeleton'

/** The screen an app's frame shows. */
export interface AppScreenFrame {
  src: string
  title: string
  host: AppBridgeHost
}

interface Props {
  /** None yet while what it shows is still loading. */
  frame: AppScreenFrame | null
  /** The app, for its placeholder; none for a plain one. */
  app?: AppIdentity | null
  /** The frame and its loading, for one who picks elements on the screen too. */
  picking?: { ref: RefObject<HTMLIFrameElement | null>; onLoad: () => void }
}

/** An app's screen over one placeholder that holds its place until the screen has faded in, both on the colour apps
 *  are given as `--canvas-bg` (`surface.canvas`), so an app that follows it fills its space with no edge. */
export function AppScreen({ frame, app = null, picking }: Props) {
  const loading = useFrameLoading()
  const onLoad = () => {
    loading.onLoad()
    picking?.onLoad()
  }
  return (
    <Box position="relative" w="full" h="full" bg="surface.canvas">
      {!loading.isSettled && (
        <Box position="absolute" inset={0}>
          <AppFrameSkeleton app={app} />
        </Box>
      )}
      {frame && <AppFrame {...frame} isLoaded={loading.isLoaded} onLoad={onLoad} frameRef={picking?.ref} />}
    </Box>
  )
}
