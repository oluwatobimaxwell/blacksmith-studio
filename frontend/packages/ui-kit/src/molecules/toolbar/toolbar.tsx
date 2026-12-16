import { Flex, type FlexProps } from '@chakra-ui/react'
import { X } from 'lucide-react'
import { type ReactNode } from 'react'
import { IconButton } from '../../atoms/icon-button'

export interface ToolbarProps extends Omit<FlexProps, 'children'> {
  /** Left-aligned content — brand chip, title, breadcrumb, etc. */
  start?: ReactNode
  /** Right-aligned content. Replaces the default close button when set. */
  end?: ReactNode
  /** Shorthand: renders an `×` close button on the right. Ignored if
   *  `end` is set. */
  onClose?: () => void
  /** Aria label for the default close button. */
  closeLabel?: string
  /** Float the bar over the surface below instead of stacking above it.
   *  For a panel that opens on a full-bleed image — an agent portrait —
   *  where a bar on top crops the picture and leaves an empty strip
   *  where the panel has no title to put. Pinned to the top-right so it
   *  shrinks to its actions rather than spanning; the default close
   *  swaps to a scrimmed circle so it reads against any image. The
   *  positioned ancestor is the caller's to provide. */
  overlay?: boolean
}

const TOOLBAR_MIN_H = '60px'

/**
 * Slim horizontal bar with `start` (left) and `end` (right) slots.
 * Used as a header for screens, panels, sheets, and any surface that
 * needs a "[content] · · · [actions]" row. Reserves a fixed minimum
 * height so adjacent toolbars stay aligned whether or not actions
 * render.
 */
export function Toolbar({ start, end, onClose, closeLabel = 'Close', overlay = false, ...rest }: ToolbarProps) {
  if (!start && !end && !onClose) return null
  return (
    <Flex
      as="header"
      flexShrink={0}
      minH={overlay ? 0 : TOOLBAR_MIN_H}
      borderBottom={overlay ? undefined : '1px solid'}
      borderColor={overlay ? undefined : 'border.subtle'}
      px="lg"
      py="sm"
      align="center"
      justify="space-between"
      gap="md"
      {...(overlay
        ? {
            position: 'absolute' as const,
            top: 0,
            right: 0,
            zIndex: 2,
            bg: 'transparent',
          }
        : {})}
      {...rest}
    >
      <Flex flex={1} minW={0} align="center" gap="md" flexWrap="nowrap" overflow="hidden">
        {start}
      </Flex>
      {end ??
        (onClose &&
          (overlay ? (
            <IconButton
              aria-label={closeLabel}
              icon={<X size={16} />}
              variant="ghost"
              onClick={onClose}
              boxSize="32px"
              minW="32px"
              borderRadius="full"
              color="white"
              bg="blackAlpha.600"
              _hover={{ bg: 'blackAlpha.800', color: 'white' }}
            />
          ) : (
            <IconButton aria-label={closeLabel} icon={<X size={16} />} variant="ghost" size="sm" onClick={onClose} />
          )))}
    </Flex>
  )
}
