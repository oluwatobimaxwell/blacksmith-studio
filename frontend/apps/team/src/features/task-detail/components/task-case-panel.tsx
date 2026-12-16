import { Box, Flex } from '@chakra-ui/react'
import { taskTarget, useChatQaCase } from '@/api/hooks/chat'
import { QaCaseDetail, QaCaseGone, QaCaseNav, QaCaseSkeleton } from '@/shared/components/qa-checklist'

interface Props {
  taskId: string
  caseId: string
  onSelectCase: (caseId: string) => void
}

/** One test case in the right-hand panel: how to run it and its history, with a footer to step through the rest. */
export function TaskCasePanel({ taskId, caseId, onSelectCase }: Props) {
  const target = taskTarget(taskId)
  const { qaCase, isMissing } = useChatQaCase(target, caseId)
  if (!qaCase) {
    return (
      <Box px="lg" py="md">
        {isMissing ? <QaCaseGone /> : <QaCaseSkeleton />}
      </Box>
    )
  }

  return (
    <Flex direction="column" flex={1} minH={0}>
      <Box flex={1} minH={0} overflowY="auto" px="lg" py="md">
        <QaCaseDetail target={target} qaCase={qaCase} />
      </Box>
      <Box flexShrink={0} px="lg" py="sm" borderTopWidth="1px" borderColor="border.subtle" bg="surface.paper">
        <QaCaseNav record={qaCase} onSelectCase={onSelectCase} />
      </Box>
    </Flex>
  )
}
