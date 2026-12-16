import type { ReactNode } from 'react'
import { Flex, SplitScreen } from '@blacksmith/ui-kit'
import { useBelowBreakpoint } from '@/shared/hooks'

interface Props {
  /** The column down the left: a list to pick from. */
  list: ReactNode
  /** What was picked, beside it. */
  children: ReactNode
  /** Where the list's width is remembered once dragged, one per page. */
  persistWidthKey: string
}

/** A studio page as a list down its left, which can be dragged wider or narrower, and what is picked from it beside;
 *  the list above on a phone. Shared by the Changes and Code pages, so the two read alike. */
export function InnerPanelLayout({ list, children, persistWidthKey }: Props) {
  const isNarrow = useBelowBreakpoint('md')
  const column = (
    <Flex direction="column" h="full" overflowY="auto" px="xs" py="sm">
      {list}
    </Flex>
  )
  if (isNarrow) {
    return (
      <Flex flex={1} minH={0} direction="column">
        <Flex direction="column" maxH="40%" flexShrink={0} borderBottom="1px solid" borderColor="border.subtle">
          {column}
        </Flex>
        <Flex direction="column" flex={1} minH={0}>
          {children}
        </Flex>
      </Flex>
    )
  }
  return (
    <SplitScreen
      flex={1}
      minH={0}
      isOpen
      placement="left"
      right={column}
      rightBg="surface.canvas"
      rightWidth="300px"
      minRightWidth={200}
      maxRightWidth="50%"
      persistWidthKey={persistWidthKey}
    >
      <Flex direction="column" h="full" minW={0} minH={0}>
        {children}
      </Flex>
    </SplitScreen>
  )
}
