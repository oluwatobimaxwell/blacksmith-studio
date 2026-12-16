import { Box } from '@chakra-ui/react'
import { ListChecks, RotateCcw } from 'lucide-react'
import type { QaCase } from '@blacksmith/api'
import { useQaCaseActions } from './hooks/use-qa-case-actions'
import { useQaCaseFilter } from './hooks/use-qa-case-filter'
import { AddQaCaseRow } from './add-qa-case-row'
import { QaCaseRow } from './qa-case-row'
import { QaCaseToolbar } from './qa-case-toolbar'
import type { ChatTarget } from '@/api/hooks/chat'
import { FoldingGroup } from '@/shared/components/folding-group'

interface Props {
  target: ChatTarget
  cases: readonly QaCase[]
  canMark: boolean
  /** A way to add a case at the foot, for whoever may mark them; left off where the page adds them elsewhere. */
  canAdd?: boolean
  selectedCaseId: string | null
  onSelectCase: (caseId: string) => void
}

/** The cases, narrowed to one result when wanted, under folding groups as the task list has them: the ticket's own
 *  first, then the regression checks, each a row on one grid; and a way to add one. */
export function QaCaseList({ target, cases, canMark, canAdd = true, selectedCaseId, onSelectCase }: Props) {
  const actions = useQaCaseActions(target)
  const view = useQaCaseFilter(cases)
  return (
    <>
      {cases.length > 0 && (
        <QaCaseToolbar
          filter={view.filter}
          options={view.options}
          onFilter={view.setFilter}
          nextCaseId={canMark ? view.nextCaseId : null}
          onSelectCase={onSelectCase}
        />
      )}
      {view.groups.map((group) => (
        <FoldingGroup
          key={group.kind}
          label={group.label}
          icon={
            group.kind === 'regression' ? <RotateCcw size={13} aria-hidden /> : <ListChecks size={13} aria-hidden />
          }
          count={view.tallyOf.get(group.kind)}
        >
          {group.cases.map((qaCase) => (
            <QaCaseRow
              key={qaCase.id}
              qaCase={qaCase}
              position={view.positionOf.get(qaCase.id) ?? 0}
              canMark={canMark}
              showsTicket={target.kind === 'session'}
              actions={actions}
              isSelected={selectedCaseId === qaCase.id}
              onSelect={onSelectCase}
            />
          ))}
        </FoldingGroup>
      ))}
      {canMark && canAdd && (
        <Box borderTopWidth="1px" borderColor="border.subtle">
          <AddQaCaseRow target={target} />
        </Box>
      )}
    </>
  )
}
