import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { SplitScreen } from '@blacksmith/ui-kit'

interface Props {
  /** The work: the ticket's title, where it stands, its brief and its discussion. */
  main: ReactNode
  /** The ticket's facts, in a rail beside the work. Absent, as while it loads, the work is the whole page. */
  rail?: ReactNode
  /** Whether the rail is shown, as the bar above it says. */
  isRailOpen: boolean
}

/**
 * The ticket split in two, each side scrolling on its own: the work on the left at a width a line of the brief stays
 * readable at, and its facts in a rail down the right, dragged wider or narrower, or put away from the bar above.
 */
export function TaskLayout({ main, rail, isRailOpen }: Props) {
  const work = (
    <Box as="article" h="full" minW={0} overflowY="auto">
      <Box maxW="840px" mx="auto" px={{ base: 'md', md: 'xxl' }} pt={{ base: 'lg', md: 'xl' }} pb="xxl">
        {main}
      </Box>
    </Box>
  )
  if (!rail) return work
  return (
    <SplitScreen
      h="full"
      isOpen={isRailOpen}
      right={
        <Box as="aside" aria-label="Task details" px="lg" pt="md" pb="xl">
          {rail}
        </Box>
      }
      rightWidth="320px"
      rightBg="surface.canvas"
      minRightWidth={280}
      maxRightWidth="45%"
      persistWidthKey="task:details-width"
    >
      {work}
    </SplitScreen>
  )
}
