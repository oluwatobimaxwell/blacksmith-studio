import { Box, Flex } from '@chakra-ui/react'
import { SlidesNav } from './slides-nav'
import { usePptxRender } from './use-pptx-render'
import { UNREADABLE_FILE } from './viewer-problem'
import { ViewerSheet } from './viewer-sheet'
import { ViewerSheetStatus } from './viewer-sheet-status'

/** A PowerPoint deck on a dark stage, one slide at a time, with a way through it. */
export function SlidesViewer({ src }: { src: string }) {
  const deck = usePptxRender(src)
  return (
    <ViewerSheet isWide>
      {deck.state.status !== 'ready' && (
        <ViewerSheetStatus problem={deck.state.status === 'error' ? UNREADABLE_FILE : undefined} />
      )}
      <Flex
        display={deck.state.status === 'ready' ? 'flex' : 'none'}
        direction="column"
        position="relative"
        h="full"
        minH="320px"
        bg="night.canvas"
      >
        <Box flex={1} minH={0} overflow="auto" px={{ base: 'md', md: 'xl' }} pt={{ base: 'md', md: 'xl' }} pb="64px">
          <Box ref={deck.containerRef} w="full" maxW="1280px" mx="auto" />
        </Box>
        {deck.count > 1 && <SlidesNav index={deck.index} count={deck.count} onGo={deck.go} />}
      </Flex>
    </ViewerSheet>
  )
}
