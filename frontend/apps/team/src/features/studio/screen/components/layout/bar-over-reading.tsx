import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { ReadingColumn } from './reading-column'

interface Props {
  /** Across the page's top, its full width, staying put: the page's own tabs. */
  bar: ReactNode
  /** What reads under it, scrolling, at the chat's width. */
  children: ReactNode
}

/** A studio page with tabs of its own: they run as a second bar the page's width under the studio's tabs, and what
 *  they show reads top to bottom under them. */
export function BarOverReading({ bar, children }: Props) {
  return (
    <Flex direction="column" flex={1} minH={0}>
      {bar}
      <ReadingColumn>{children}</ReadingColumn>
    </Flex>
  )
}
