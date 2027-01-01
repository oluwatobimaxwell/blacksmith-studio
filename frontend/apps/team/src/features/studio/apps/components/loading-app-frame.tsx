import { Box } from '@chakra-ui/react'
import type { AppScreenError } from '@blacksmith/apps-sdk/protocol'
import { useFrameLoading } from '../hooks/use-frame-loading'
import type { AppIdentity } from '../utils/app-identity'
import type { AppScreenFrame, AppScreenPicking } from '../utils/app-screen-frame'
import { AppFrame } from './app-frame'
import { AppFrameSkeleton } from './app-frame-skeleton'

interface Props {
  frame: AppScreenFrame | null
  app: AppIdentity | null
  picking?: AppScreenPicking
  onError: (error: AppScreenError) => void
}

/** An app's screen over one placeholder that holds its place until the screen has faded in. */
export function LoadingAppFrame({ frame, app, picking, onError }: Props) {
  const loading = useFrameLoading()
  const onLoad = () => {
    loading.onLoad()
    picking?.onLoad()
  }
  return (
    <>
      {!loading.isSettled && (
        <Box position="absolute" inset={0}>
          <AppFrameSkeleton app={app} />
        </Box>
      )}
      {frame && (
        <AppFrame {...frame} isLoaded={loading.isLoaded} onLoad={onLoad} onError={onError} frameRef={picking?.ref} />
      )}
    </>
  )
}
