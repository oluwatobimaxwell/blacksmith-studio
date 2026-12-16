import { memo } from 'react'
import { ChevronDown, ListChecks } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { ChatCard, ChatCardRow, IconButton, Text } from '@blacksmith/ui-kit'
import type { TaskRun } from '@blacksmith/api'
import { QaCaseList, QaProgressBar, qaTally } from '@/shared/components/qa-checklist'
import { useQaChecklistCard } from '../../hooks/use-qa-checklist-card'
import { TestCaseDrawer } from '../tests/test-case-drawer'
import { useOptionalQa } from './qa-context'

interface Props {
  run: TaskRun
}

/**
 * The test cases, in the conversation where the QA engineer wrote them. The
 * checklist belongs to the ticket, so only the latest round draws it; an
 * earlier round, or one in a chat drawn outside a studio, says what it wrote.
 * A case opens whole in a drawer, as on the Test cases tab.
 */
export const QaChecklistCard = memo(function QaChecklistCard({ run }: Props) {
  const qa = useOptionalQa()
  const card = useQaChecklistCard()

  if (!qa || run.id !== qa.latestRunId) {
    return (
      <Text fontSize="13px" color="ink.muted">
        {run.message}
      </Text>
    )
  }

  return (
    <>
      <ChatCard
        icon={ListChecks}
        title="Test cases"
        description={qaTally(qa.progress)}
        isWide
        status={
          <IconButton
            aria-label={`Test cases, ${card.isOpen ? 'hide' : 'show'} them`}
            aria-expanded={card.isOpen}
            icon={<ChevronDown size={14} />}
            variant="ghost"
            size="xs"
            color="ink.faint"
            transform={card.isOpen ? 'rotate(180deg)' : undefined}
            onClick={card.toggle}
          />
        }
      >
        <ChatCardRow>
          <QaProgressBar progress={qa.progress} />
        </ChatCardRow>
        {card.isOpen && (
          <Box borderTopWidth="1px" borderColor="border.subtle">
            <QaCaseList
              target={qa.target}
              cases={qa.cases}
              canMark={qa.canMark}
              selectedCaseId={card.caseId}
              onSelectCase={card.openCase}
            />
          </Box>
        )}
      </ChatCard>
      <TestCaseDrawer target={qa.target} caseId={card.caseId} onOpenCase={card.openCase} onClose={card.closeCase} />
    </>
  )
})
