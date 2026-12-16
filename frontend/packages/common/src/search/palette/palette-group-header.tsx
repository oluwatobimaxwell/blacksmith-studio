import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface PaletteGroupHeaderProps {
  label: string
  /** Rendered as `3 of 9` when the group is capped, `9` when it is not. */
  shown?: number
  total?: number
  /** Right-side slot for sections that carry an action instead of a count. */
  action?: ReactNode
}

/**
 * Sticky, so the family a row belongs to is still readable after
 * scrolling past its heading — in a federated list "what kind of
 * thing is this" is the question the heading exists to answer, and it
 * stops answering the moment it leaves the viewport.
 */
export function PaletteGroupHeader({ label, shown, total, action }: PaletteGroupHeaderProps) {
  return (
    <Flex
      position="sticky"
      top="0"
      zIndex={1}
      align="center"
      justify="space-between"
      gap="sm"
      px="md"
      pt="md"
      pb="xs"
      bg="surface.paper"
    >
      <Text variant="eyebrow" fontSize="10px" letterSpacing="0.16em" fontWeight={600} color="ink.faint">
        {label}
      </Text>
      {action}
      {!action && total !== undefined && (
        <Text fontFamily="mono" fontSize="10.5px" color="ink.faint" letterSpacing="wide">
          {shown !== undefined && shown < total ? `${shown} of ${total}` : total}
        </Text>
      )}
    </Flex>
  )
}
