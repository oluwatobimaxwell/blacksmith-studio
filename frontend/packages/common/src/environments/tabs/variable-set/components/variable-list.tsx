import type { ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import type { PreviewVariable } from '@blacksmith/api'
import { Divider } from '@blacksmith/ui-kit'
import { FoldingGroup, FoldingGroupEmpty } from '../../../../folding-group'
import { VariableRow } from '../../../../variables'
import type { VariableSetRow } from '../utils/variable-set-rows'

interface Props {
  title: string
  rows: VariableSetRow[]
  /** At the heading's end, such as a link to where these are changed. */
  action?: ReactNode
  emptyLabel: string
  onNoteClick: (key: string) => void
  /** Without these the list is shown only. */
  onEdit?: (variable: PreviewVariable) => void
  onRemove?: (variable: PreviewVariable) => void
}

/** One part of a set's variables under a folding heading: the set's own, or those it reads from the shared set. */
export function VariableList({ title, rows, action, emptyLabel, onNoteClick, onEdit, onRemove }: Props) {
  return (
    <FoldingGroup label={title} count={rows.length} isOnPage action={action}>
      {rows.length === 0 ? (
        <FoldingGroupEmpty>{emptyLabel}</FoldingGroupEmpty>
      ) : (
        <VStack align="stretch" spacing={0} divider={<Divider />}>
          {rows.map((row) => (
            <VariableRow
              key={row.variable.id}
              variable={row.variable}
              note={row.note}
              onNoteClick={row.note ? () => onNoteClick(row.variable.key) : undefined}
              isMuted={row.isOverridden}
              resolved={row.resolved}
              onEdit={onEdit}
              onRemove={onRemove}
              isOnPage
            />
          ))}
        </VStack>
      )}
    </FoldingGroup>
  )
}
