import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { QaCaseRecord } from '@blacksmith/api'
import { QaCaseStep } from './qa-case-step'

interface Props {
  record: QaCaseRecord
  onSelectCase: (caseId: string) => void
}

/** Previous and next through the checklist, from the case record itself, and where this case sits. */
export function QaCaseNav({ record, onSelectCase }: Props) {
  return (
    <Flex align="center" justify="space-between" gap="sm">
      <QaCaseStep link={record.previous} label="Previous" direction="previous" onSelectCase={onSelectCase} />
      <Text fontSize="12px" color="ink.faint" sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {record.position} of {record.total}
      </Text>
      <QaCaseStep link={record.next} label="Next" direction="next" onSelectCase={onSelectCase} />
    </Flex>
  )
}
