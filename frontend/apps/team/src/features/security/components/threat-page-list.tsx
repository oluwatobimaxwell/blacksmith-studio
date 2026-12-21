import type { ReactNode } from 'react'
import { Center } from '@chakra-ui/react'
import { FoldingGroup } from '@blacksmith/common/folding-group'
import { RecordList, Spinner, Text } from '@blacksmith/ui-kit'
import type { ThreatRow, ThreatSection } from '../utils'

interface Props {
  sections: readonly ThreatSection[]
  isLoading: boolean
  /** What the list says with nothing in it. */
  empty: string
  /** One threat's row. */
  children: (row: ThreatRow) => ReactNode
}

/** The threats of one list on the security page, a group for each severity, worst first; or why there are none. */
export function ThreatPageList({ sections, isLoading, empty, children }: Props) {
  if (isLoading) {
    return (
      <Center py="lg">
        <Spinner size="sm" />
      </Center>
    )
  }
  if (!sections.length) {
    return (
      <Text fontSize="14px" color="ink.muted" py="md">
        {empty}
      </Text>
    )
  }
  return (
    <>
      {sections.map((section) => (
        <FoldingGroup key={section.severity} label={section.title} count={section.rows.length} isOnPage>
          <RecordList items={section.rows} getItemKey={(row) => row.group.key} renderItem={children} isOnPage />
        </FoldingGroup>
      ))}
    </>
  )
}
