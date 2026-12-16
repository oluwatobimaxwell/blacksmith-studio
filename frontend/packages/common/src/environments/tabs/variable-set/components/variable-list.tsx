import type { ReactNode } from 'react'
import { HStack, VStack } from '@chakra-ui/react'
import type { PreviewVariable } from '@blacksmith/api'
import { Divider, Text } from '@blacksmith/ui-kit'
import { VariableRow } from '../../../../variables'
import type { VariableSetRow } from '../utils/variable-set-rows'

interface Props {
  title: string
  rows: VariableSetRow[]
  /** Right of the title, such as a link to where these are changed. */
  action?: ReactNode
  emptyLabel: string
  onNoteClick: (key: string) => void
  /** Without these the list is shown only. */
  onEdit?: (variable: PreviewVariable) => void
  onRemove?: (variable: PreviewVariable) => void
}

/** One part of a set's variables under its heading: the set's own, or those it reads from the shared set. */
export function VariableList({ title, rows, action, emptyLabel, onNoteClick, onEdit, onRemove }: Props) {
  return (
    <VStack align="stretch" spacing={0}>
      <HStack
        justify="space-between"
        px="lg"
        py="sm"
        bg="surface.canvas"
        borderBottom="1px solid"
        borderColor="border.subtle"
      >
        <Text variant="eyebrow">{`${title} · ${rows.length}`}</Text>
        {action}
      </HStack>
      {rows.length === 0 ? (
        <Text px="lg" py="lg" fontSize="13px" color="ink.muted">
          {emptyLabel}
        </Text>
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
            />
          ))}
        </VStack>
      )}
    </VStack>
  )
}
