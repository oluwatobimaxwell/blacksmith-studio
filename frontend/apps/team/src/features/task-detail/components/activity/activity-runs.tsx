import { ChevronRight } from 'lucide-react'
import { Box, Collapse } from '@chakra-ui/react'
import { Flex, RecordList, Text, useDisclosure } from '@blacksmith/ui-kit'
import type { FlowActionRun } from '@blacksmith/api'
import { LifecycleRow } from '../lifecycle'
import { runsSummary } from '../../utils/runs-summary'

/** Under a move, what the stage it entered or left ran: folded to a count until somebody opens it. */
export function ActivityRuns({ runs }: { runs: FlowActionRun[] }) {
  const { isOpen, onToggle } = useDisclosure()
  return (
    <Flex direction="column" w="full" minW={0}>
      <Flex
        as="button"
        type="button"
        onClick={onToggle}
        align="center"
        gap="2xs"
        alignSelf="flex-start"
        color="ink.faint"
        _hover={{ color: 'ink.muted' }}
        _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
        aria-expanded={isOpen}
      >
        <Box display="inline-flex" transform={isOpen ? 'rotate(90deg)' : 'none'} transition="transform 0.15s ease">
          <ChevronRight size={12} aria-hidden />
        </Box>
        <Text as="span" fontSize="13px" color="inherit">
          {runsSummary(runs)}
        </Text>
      </Flex>
      <Collapse in={isOpen} animateOpacity unmountOnExit>
        <RecordList
          items={runs}
          getItemKey={(run) => run.id}
          renderItem={(run) => <LifecycleRow run={run} />}
          isOnPage
          mt="xs"
        />
      </Collapse>
    </Flex>
  )
}
