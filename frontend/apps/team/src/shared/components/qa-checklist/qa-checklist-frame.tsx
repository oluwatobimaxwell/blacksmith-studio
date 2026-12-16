import { Box } from '@chakra-ui/react'
import { RecordFrame } from '@blacksmith/ui-kit'
import type { TaskQaChecklist } from './hooks/use-task-qa-checklist'
import { QaCaseList } from './qa-case-list'
import { QaProgressSummary } from './qa-progress-summary'
import type { ChatTarget } from '@/api/hooks/chat'

interface Props {
  target: ChatTarget
  qa: TaskQaChecklist
  selectedCaseId: string | null
  onSelectCase: (caseId: string) => void
}

/** The ticket's test cases in one card: how far they got, then the list. A case opens wherever the page opens it. */
export function QaChecklistFrame({ target, qa, selectedCaseId, onSelectCase }: Props) {
  return (
    <RecordFrame bg="surface.paper">
      <Box px="lg" py="md">
        <QaProgressSummary progress={qa.progress} />
      </Box>
      <QaCaseList
        target={target}
        cases={qa.cases}
        canMark={qa.canMark}
        selectedCaseId={selectedCaseId}
        onSelectCase={onSelectCase}
      />
    </RecordFrame>
  )
}
