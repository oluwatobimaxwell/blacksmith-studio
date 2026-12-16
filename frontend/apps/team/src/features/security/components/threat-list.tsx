import type { ReactNode } from 'react'
import { Center } from '@chakra-ui/react'
import { Spinner } from '@blacksmith/ui-kit'
import { InnerSidebarNote, InnerSidebarSection } from '@/shared/components/studio-frame'
import type { ThreatRow, ThreatSection } from '../utils'

interface Props<To> {
  sections: readonly ThreatSection<To>[]
  isLoading: boolean
  /** What the list says with nothing in it. */
  empty: string
  /** One threat's row, as the sidebar it is in draws it. */
  children: (row: ThreatRow<To>) => ReactNode
}

/** The threats of one list in a threats sidebar, by how bad, worst first; or why there are none. */
export function ThreatList<To>({ sections, isLoading, empty, children }: Props<To>) {
  if (isLoading) {
    return (
      <Center py="lg">
        <Spinner size="sm" />
      </Center>
    )
  }
  if (!sections.length) return <InnerSidebarNote>{empty}</InnerSidebarNote>
  return (
    <>
      {sections.map((section) => (
        <InnerSidebarSection key={section.severity} title={section.title} count={section.rows.length}>
          {section.rows.map(children)}
        </InnerSidebarSection>
      ))}
    </>
  )
}
