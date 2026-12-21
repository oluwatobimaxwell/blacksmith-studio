import type { DragEventHandler, ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex, PanelHost, SplitScreen } from '@blacksmith/ui-kit'
import { PAGE_CONTAINER } from '@/shared/utils/by-page'
import { StudioBarContext, useStudioBarState } from './bar-slot'
import { BAR_HEIGHT } from './utils'

interface Props {
  header: ReactNode
  /** The page open. */
  main: ReactNode
  /** Beside every page; dragged wider or narrower. A studio without one hosts the panels its pages and bar open
   *  instead, the whole height of the frame like this one. */
  panel?: ReactNode
  isPanelOpen?: boolean
  /** What the main region is called, for a screen reader. */
  mainLabel?: string
  onDragStart?: DragEventHandler
  /** Dialogs and the like, outside the frame. */
  children?: ReactNode
}

/** A project page's frame beside the studio's sidebar: its bar across the top, the page under it, and the panel beside
 *  them, from the top of the frame, its header level with the bar. */
export function StudioLayout({ header, main, panel, isPanelOpen = false, mainLabel, onDragStart, children }: Props) {
  const bar = useStudioBarState()
  const frame = (
    <Flex position="relative" direction="column" h="full" flex={1} minW={0}>
      <Flex minW={0} direction="column">
        {header}
      </Flex>
      <Box
        as="section"
        aria-label={mainLabel}
        display="flex"
        flexDirection="column"
        flex={1}
        minW={0}
        minH={0}
        sx={PAGE_CONTAINER}
      >
        {main}
      </Box>
    </Flex>
  )
  return (
    <StudioBarContext.Provider value={bar}>
      <Flex flex={1} minW={0} h="100dvh" minH={0} bg="surface.canvas" onDragStart={onDragStart}>
        {panel === undefined ? (
          <PanelHost headerHeight={BAR_HEIGHT}>{frame}</PanelHost>
        ) : (
          <SplitScreen
            flex={1}
            minH={0}
            isOpen={isPanelOpen}
            right={panel}
            rightWidth={{ base: '100%', md: '420px', xl: '560px' }}
            rightBg="surface.canvas"
            persistWidthKey="task-studio:panel-width"
          >
            {frame}
          </SplitScreen>
        )}
        {children}
      </Flex>
    </StudioBarContext.Provider>
  )
}
