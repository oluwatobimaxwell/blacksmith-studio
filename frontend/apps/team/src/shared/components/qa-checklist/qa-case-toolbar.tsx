import { PlayCircle } from 'lucide-react'
import { Button, Flex, SegmentedControl } from '@blacksmith/ui-kit'
import type { QaCaseFilter } from './utils'

interface Props {
  filter: QaCaseFilter
  options: { value: QaCaseFilter; label: string }[]
  onFilter: (filter: QaCaseFilter) => void
  /** The case to test next, or null once every case has been run. */
  nextCaseId: string | null
  onSelectCase: (caseId: string) => void
}

/** Above the list: narrow it to one result, and open the next case nobody has tested yet. */
export function QaCaseToolbar({ filter, options, onFilter, nextCaseId, onSelectCase }: Props) {
  return (
    <Flex
      align="center"
      justify="space-between"
      gap="sm"
      wrap="wrap"
      px="lg"
      py="sm"
      borderBottomWidth="1px"
      borderColor="border.subtle"
    >
      <SegmentedControl
        options={options}
        value={filter}
        onChange={onFilter}
        size="xs"
        isFullWidth={false}
        ariaLabel="Show test cases"
      />
      {nextCaseId && (
        <Button
          size="xs"
          variant="soft"
          leftIcon={<PlayCircle size={13} aria-hidden />}
          onClick={() => onSelectCase(nextCaseId)}
        >
          Test next
        </Button>
      )}
    </Flex>
  )
}
