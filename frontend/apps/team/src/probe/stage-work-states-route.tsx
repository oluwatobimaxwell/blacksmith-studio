import { Box, VStack } from '@chakra-ui/react'
import { useSearchParams } from 'react-router-dom'
import { Text } from '@blacksmith/ui-kit'
import { StageWorkNotice } from '@/features/studio/composer/components/stage-work-notice'
import { WaitingCard } from '@/features/studio/conversation/components/waiting-card'
import type { RunWaiting } from '@/features/studio/conversation/utils/run-waiting'
import { StageWorkLines } from './stage-work-lines'
import type { StageAtWork } from '@/features/studio/conversation/utils/stage-at-work'
import type { SubAgentItem } from '@/features/studio/conversation/utils/timeline-types'

const ITEM: SubAgentItem = {
  type: 'sub-agent',
  id: 'sub-agent:probe',
  flow: { stage: 'test', agent: 'farah', role: 'tester', asked: "Run the ticket's test cases." },
  brief: "Run the ticket's test cases.",
  at: '2027-01-01T07:14:00Z',
  runId: 'run-probe',
  turns: [],
}

const WORKING: StageAtWork = {
  item: ITEM,
  moveId: 'probe-move',
  taskId: 'probe-ticket',
  taskCode: 'BACKLOG-010',
  state: 'working',
  summary: 'Prepared the workspace, read 18 files, ran 65 commands, changed 24 files',
  now: 'Running npx vitest run src/components/popover/Popover.test.tsx',
  todo: [
    {
      id: '1',
      subject: 'Run the modal and popover tests',
      activeForm: 'Running the modal and popover tests',
      status: 'completed',
    },
    {
      id: '2',
      subject: 'Check the drawer stacks over the modal',
      activeForm: 'Checking the drawer stacks over the modal',
      status: 'in_progress',
    },
    {
      id: '3',
      subject: 'Record the results on the ticket',
      activeForm: 'Recording the results on the ticket',
      status: 'pending',
    },
  ],
  isQueued: false,
}

const WAITING: StageAtWork = {
  ...WORKING,
  state: 'waiting',
  now: 'Paused after the popover tests. Two of the drawer cases still fail; I will pick them up when you say so.',
  todo: null,
}

const STOPPED: StageAtWork = {
  ...WORKING,
  state: 'stopped',
  now: 'The AI service kept failing while the tester worked, so it stopped.',
  todo: null,
}

const BUILDING: StageAtWork = {
  ...WORKING,
  item: {
    ...ITEM,
    id: 'teammate:probe',
    flow: { stage: 'build', agent: '', role: 'teammate', asked: 'Build the ticket.' },
  },
  summary: 'Read 12 files, ran 9 commands, changed 6 files',
  now: 'Editing src/components/drawer/Drawer.tsx',
}

const QUEUED: StageAtWork = { ...WORKING, summary: '', todo: null, isQueued: true }

const NO_ROOM: RunWaiting = {
  reason: 'Every sandbox of the workspace is in use. The tester starts as soon as one is free.',
  since: '2027-01-01T07:14:00Z',
  projectId: 'probe-project',
  onTryAgain: () => undefined,
  isTryingAgain: false,
}

const STATES: Record<string, StageAtWork> = { waiting: WAITING, stopped: STOPPED, build: BUILDING, queued: QUEUED }

/** The Flow stage box over a chat's composer, for checking its design: at work (no state), stopped to wait for the
 *  person (`?state=waiting`), or stopped before it finished (`?state=stopped`); Build's teammate at work (`?state=build`). */
export function StageWorkStatesRoute() {
  const [params] = useSearchParams()
  const stage = STATES[params.get('state') ?? ''] ?? WORKING
  return (
    <Box minH="100vh" bg="surface.canvas" display="flex" alignItems="flex-end" justifyContent="center" pb="xl">
      <VStack w="full" maxW="720px" spacing="sm" align="center">
        <StageWorkLines item={stage.item} />
        {stage.isQueued ? (
          <WaitingCard waiting={NO_ROOM} />
        ) : (
          <StageWorkNotice
            stage={stage}
            send={() => undefined}
            onContinue={() => undefined}
            onSelect={() => undefined}
          />
        )}
        <Box w="full" borderWidth="1px" borderColor="border.subtle" borderRadius="xl" px="md" py="md" minH="96px">
          <Text fontSize="sm" color="ink.faint">
            Message Tester
          </Text>
        </Box>
      </VStack>
    </Box>
  )
}
