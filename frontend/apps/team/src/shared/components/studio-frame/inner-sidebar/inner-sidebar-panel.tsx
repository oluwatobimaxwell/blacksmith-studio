import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { BAR_HEIGHT } from '../utils/bar-height'

interface Props {
  /** What it lists, at its head. */
  title: string
  /** At its head's end: a way to add one, its fold. */
  action?: ReactNode
  /** Its sections. */
  children: ReactNode
  /** Pinned to its foot, apart from the sections. */
  footer?: ReactNode
  /** Its head's height: the studio's bar it sits beside, or, drawn under it in a page, the page's own bars. */
  headHeight?: string
}

/** An inner sidebar as it is drawn: its title and actions, its sections scrolling on their own, and what stands at its
 *  foot. Drawn on its own, such as in a page's own panel, it has nothing to do with the frame's sidebar column. */
export function InnerSidebarPanel({ title, action, children, footer, headHeight = BAR_HEIGHT }: Props) {
  return (
    <Flex as="nav" aria-label={title} direction="column" h="full" minH={0}>
      <Flex
        align="center"
        justify="space-between"
        gap="sm"
        h={headHeight}
        flexShrink={0}
        px="md"
        borderBottom={headHeight === BAR_HEIGHT ? undefined : '1px solid'}
        borderColor="border.subtle"
      >
        <Text fontSize="13px" fontWeight={600} color="ink" noOfLines={1}>
          {title}
        </Text>
        {action}
      </Flex>
      <Flex direction="column" gap="lg" flex={1} minH={0} overflowY="auto" px="sm" pt="md" pb="lg">
        {children}
      </Flex>
      {footer && (
        <Flex direction="column" flexShrink={0} px="sm" py="sm">
          {footer}
        </Flex>
      )}
    </Flex>
  )
}
