import { Flex } from '@blacksmith/ui-kit'
import { Box } from '@chakra-ui/react'
import type { TaskQaChecklist } from './hooks/use-task-qa-checklist'

/** The cases in a bar of three parts: passed, failed, and still to test. Nothing before there are any. */
export function QaProgressBar({ progress, h = '6px' }: { progress: TaskQaChecklist['progress']; h?: string }) {
  const { total, passed, failed } = progress
  const untested = total - passed - failed
  if (total === 0) return null
  return (
    <Flex
      h={h}
      gap="2px"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={passed}
      aria-label="Test cases passed"
    >
      {passed > 0 && <Box flex={passed} borderRadius="full" bg="success" transition="flex 0.2s ease" />}
      {failed > 0 && <Box flex={failed} borderRadius="full" bg="danger" transition="flex 0.2s ease" />}
      {untested > 0 && <Box flex={untested} borderRadius="full" bg="border.subtle" transition="flex 0.2s ease" />}
    </Flex>
  )
}
