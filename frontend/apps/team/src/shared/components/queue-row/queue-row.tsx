import type { ReactNode } from 'react'
import { Flex, IconTile } from '@blacksmith/ui-kit'
import type { LucideIcon } from 'lucide-react'

interface Props {
  icon: LucideIcon
  /** The colour token its tile is tinted with; unset, a quiet tile. */
  color?: string
  /** Where to start: on a soft ground, with no rule above the row after it. */
  isFirst?: boolean
  /** Its top line: what it is. */
  heading: ReactNode
  /** Under the heading: why, or what changes. */
  detail: ReactNode
  /** The row's one move, on its right, after anything beside it. */
  children: ReactNode
}

/** One row of a queue of things to act on, worst first: a tinted tile, what it is and why, and the move that clears
 *  it. The project home's queue. */
export function QueueRow({ icon, color, isFirst = false, heading, detail, children }: Props) {
  return (
    <Flex
      as="li"
      align="center"
      gap="md"
      py="md"
      px={isFirst ? 'sm' : 0}
      mx={isFirst ? '-sm' : 0}
      mb={isFirst ? 'xs' : 0}
      borderRadius={isFirst ? 'lg' : undefined}
      bg={isFirst ? 'surface.subtle' : undefined}
      borderTopWidth={isFirst ? 0 : '1px'}
      borderColor="border.subtle"
      data-first={isFirst || undefined}
      sx={{ '&:first-of-type, [data-first] + &': { borderTopWidth: 0 } }}
    >
      <IconTile icon={icon} color={color} size="md" />
      <Flex direction="column" gap="2px" flex={1} minW={0}>
        {heading}
        {detail}
      </Flex>
      {children}
    </Flex>
  )
}
