import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface PanelEmptyProps {
  /** Lucide, at 20. The tab's own icon where the panel has one, so
   *  the empty state answers the control the reader just pressed. */
  icon: ReactNode
  title: string
  /** What would be here, and what puts it here. A reader who chose
   *  this tab is owed the second half. */
  description: string
  /** The one thing they can do about it, where there is one. Most
   *  panels fill themselves as the work happens and offer nothing. */
  action?: ReactNode
}

/**
 * Nothing here yet, in a panel the reader chose to open.
 *
 * Quieter than the kit's `EmptyState`, which is sized for a whole page
 * and leads with a heading. This sits inside a tab a few hundred
 * pixels tall, so the icon is a small disc rather than a 32px glyph
 * and the type steps down with it.
 *
 * It exists because the four tabs on a ticket had four answers to the
 * same question: two hand-built states that matched each other by
 * being written twice, a page-sized `EmptyState` on the third, and a
 * single grey sentence on the fourth. Switching tabs on an untouched
 * ticket showed all four.
 */
export function PanelEmpty({ icon, title, description, action }: PanelEmptyProps) {
  return (
    <Flex direction="column" align="center" gap="md" py="xl" px="md">
      <Flex align="center" justify="center" boxSize="44px" borderRadius="full" bg="surface.subtle" color="ink.muted">
        {icon}
      </Flex>
      <Flex direction="column" align="center" gap="sm" maxW="320px">
        <Text fontSize="14px" fontWeight={600} color="ink">
          {title}
        </Text>
        <Text fontSize="12.5px" color="ink.muted" textAlign="center">
          {description}
        </Text>
      </Flex>
      {action}
    </Flex>
  )
}
