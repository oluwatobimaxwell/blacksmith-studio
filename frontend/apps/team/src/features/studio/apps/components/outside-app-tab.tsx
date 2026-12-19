import { Box } from '@chakra-ui/react'
import type { StudioBranch } from '../../utils/studio-branch'
import type { StudioSubject } from '../../screen/utils/studio-subject'
import type { OutsidePage } from '../../screen/utils/studio-pages'
import { useFrameLoading } from '../hooks/use-frame-loading'
import { useOutsideAppTab } from '../hooks/use-outside-app-tab'
import { AppFrame } from './app-frame'
import { AppFrameSkeleton } from './app-frame-skeleton'

interface Props {
  page: OutsidePage
  subject: StudioSubject
  work: StudioBranch | null
}

/** An outside app's tab: its screen, where the app is on for the project and shows in this kind of chat, over one
 *  placeholder that holds its place from the moment the tab opens, while the project's apps load and then the screen,
 *  until the screen has faded in. Both sit on the colour apps are given as `--canvas-bg` (`surface.canvas`), so an app
 *  that follows it fills its tab with no edge. */
export function OutsideAppTab({ page, subject, work }: Props) {
  const { screen, identity, isLoading } = useOutsideAppTab(page, subject, work)
  const loading = useFrameLoading()
  if (!screen && !isLoading) return null
  return (
    <Box position="relative" w="full" h="full" bg="surface.canvas">
      {!loading.isSettled && (
        <Box position="absolute" inset={0}>
          <AppFrameSkeleton app={identity} />
        </Box>
      )}
      {screen && <AppFrame key={screen.src} {...screen} isLoaded={loading.isLoaded} onLoad={loading.onLoad} />}
    </Box>
  )
}
