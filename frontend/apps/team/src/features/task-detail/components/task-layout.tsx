import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { PanelRightClose, PanelRightOpen } from 'lucide-react'
import { Button, Flex, IconButton, SplitScreen, Text } from '@blacksmith/ui-kit'
import { useTaskDetailsRail } from '../hooks/use-task-details-rail'
import { useTaskLayoutStacked } from '../hooks/use-task-layout-stacked'

interface Props {
  /** The work: the ticket's title, where it stands, its brief and its discussion. */
  main: ReactNode
  /** The ticket's facts, in a rail beside the work. Absent, the work is the whole page. */
  rail?: ReactNode
}

/**
 * The ticket split in two, each side scrolling on its own: the work on the left at a width a line of the brief stays
 * readable at, and its facts in a rail down the right, dragged wider or narrower, or put away and brought back. Too
 * narrow for both side by side, its facts follow its work down one column instead.
 */
export function TaskLayout({ main, rail }: Props) {
  const details = useTaskDetailsRail()
  const layout = useTaskLayoutStacked()
  const stacked = layout.isStacked && Boolean(rail)
  const work = (
    <Box
      maxW="840px"
      mx="auto"
      px={layout.isStacked ? 'lg' : { base: 'md', md: 'xxl' }}
      pt={{ base: 'lg', md: 'xl' }}
      pb="xxl"
    >
      {main}
      {stacked && (
        <Box as="aside" aria-label="Task details" mt="xxl" pt="xl" borderTop="1px solid" borderColor="border.subtle">
          {rail}
        </Box>
      )}
    </Box>
  )

  if (!rail || stacked) {
    return (
      <Box ref={layout.ref} as="article" h="full" minW={0} overflowY="auto">
        {work}
      </Box>
    )
  }

  return (
    <Box ref={layout.ref} h="full" minW={0}>
      <SplitScreen
        h="full"
        isOpen={details.isOpen}
        right={
          <Box as="aside" aria-label="Task details" px="lg" pt="md" pb="xl">
            <Flex align="center" justify="space-between" mb="md">
              <Text variant="eyebrow">Details</Text>
              <IconButton
                aria-label="Close the details"
                icon={<PanelRightClose size={16} aria-hidden />}
                variant="subtle"
                size="sm"
                onClick={details.close}
              />
            </Flex>
            {rail}
          </Box>
        }
        rightWidth="320px"
        rightBg="surface.canvas"
        minRightWidth={280}
        maxRightWidth="45%"
        persistWidthKey="task:details-width"
      >
        <Box as="article" h="full" minW={0} overflowY="auto" position="relative">
          {!details.isOpen && (
            <Flex position="absolute" top="sm" right="sm" zIndex={1}>
              <Button
                variant="subtle"
                size="sm"
                leftIcon={<PanelRightOpen size={14} aria-hidden />}
                onClick={details.open}
              >
                Details
              </Button>
            </Flex>
          )}
          {work}
        </Box>
      </SplitScreen>
    </Box>
  )
}
