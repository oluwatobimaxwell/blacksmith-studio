import { Fragment, type ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import type { DisciplineSettings } from '@blacksmith/api'
import { Divider, Text } from '@blacksmith/ui-kit'
import { DisciplineRow } from './discipline-row'

interface Props {
  title: string
  disciplines: DisciplineSettings[]
  /** What can be done to each discipline. */
  control: (discipline: DisciplineSettings) => ReactNode
  /** Shown in place of the list when there are no disciplines yet. */
  empty?: ReactNode
}

/** A group of disciplines in the disciplines drawer: its name and count, then one row each in a quiet frame. */
export function DisciplinesGroup({ title, disciplines, control, empty }: Props) {
  return (
    <Box>
      <Flex align="baseline" justify="space-between" mb="sm">
        <Text variant="eyebrow" color="ink.muted">
          {title}
        </Text>
        {disciplines.length > 0 && (
          <Text fontSize="12px" color="ink.faint" sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {disciplines.length}
          </Text>
        )}
      </Flex>
      {disciplines.length === 0 && empty ? (
        <Box borderWidth="1px" borderStyle="dashed" borderColor="border.subtle" borderRadius="lg" px="lg" py="lg">
          {empty}
        </Box>
      ) : (
        <Box borderWidth="1px" borderColor="border.subtle" borderRadius="lg" overflow="hidden">
          {disciplines.map((discipline, index) => (
            <Fragment key={discipline.key}>
              {index > 0 && <Divider />}
              <DisciplineRow discipline={discipline} control={control(discipline)} />
            </Fragment>
          ))}
        </Box>
      )}
    </Box>
  )
}
