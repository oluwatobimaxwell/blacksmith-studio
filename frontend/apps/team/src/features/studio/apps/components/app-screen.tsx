import { Box } from '@chakra-ui/react'
import type { AppScreenError } from '@blacksmith/apps-sdk/protocol'
import { useScreenTroubles } from '../hooks/use-screen-troubles'
import type { AppIdentity } from '../utils/app-identity'
import type { AppScreenFrame, AppScreenPicking } from '../utils/app-screen-frame'
import { AppCrashed } from './app-crashed'
import { AppErrorNote } from './app-error-note'
import { LoadingAppFrame } from './loading-app-frame'

interface Props {
  /** None yet while what it shows is still loading. */
  frame: AppScreenFrame | null
  /** The app, for its placeholder and its crash; none for a plain one. */
  app?: AppIdentity | null
  picking?: AppScreenPicking
  /** Asks the chat's agent to fix an error; only for someone who can edit the app. */
  onAskFix?: (error: AppScreenError) => void
}

/** An app's screen, on the colour apps are given as `--canvas-bg` (`surface.canvas`), so an app that follows it fills
 *  its space with no edge: loading over its placeholder, or, once an error took it down, what happened in its place
 *  with a way to start it again. When the app shows its own error page instead, its developer gets a note to ask for
 *  a fix. */
export function AppScreen({ frame, app = null, picking, onAskFix }: Props) {
  const screen = useScreenTroubles()
  return (
    <Box position="relative" w="full" h="full" bg="surface.canvas">
      {screen.crash ? (
        <AppCrashed crash={screen.crash} app={app} onReload={screen.reload} onAskFix={onAskFix} />
      ) : (
        <LoadingAppFrame key={screen.attempt} frame={frame} app={app} picking={picking} onError={screen.onError} />
      )}
      {screen.shown && onAskFix && (
        <AppErrorNote app={app} error={screen.shown} onAskFix={onAskFix} onDismiss={screen.dismiss} />
      )}
    </Box>
  )
}
