import type { ReactNode } from 'react'
import pluralize from 'pluralize'
import { HStack } from '@chakra-ui/react'
import type { DisciplineSettings } from '@blacksmith/api'
import { RowItem, Text } from '@blacksmith/ui-kit'
import { disciplineSummary } from '../utils'

interface Props {
  discipline: DisciplineSettings
  /** What can be done to it, at the end of the row. */
  control: ReactNode
}

/** One discipline in the disciplines drawer: its name, what it is, and how many people hold it. */
export function DisciplineRow({ discipline, control }: Props) {
  return (
    <RowItem
      px="md"
      py="sm"
      title={discipline.label}
      subtitle={disciplineSummary(discipline)}
      opacity={discipline.is_hidden ? 0.6 : 1}
      end={
        <HStack spacing="md">
          <Text variant="muted" fontSize="xs" whiteSpace="nowrap">
            {pluralize('person', discipline.holders, true)}
          </Text>
          {control}
        </HStack>
      }
    />
  )
}
