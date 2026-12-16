import { type ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { Kbd } from '../../kbd'
import { useScrollIntoView } from '../hooks'

interface PaletteRowShellProps {
  isActive: boolean
  onHover: () => void
  onSelect: (inNewTab: boolean) => void
  /** The mark or glyph that says what kind of thing this is. */
  icon: ReactNode
  /** Title, context, snippet — whatever this kind of row reads as. */
  children: ReactNode
  /** Row-specific badges, shown before the select cue. */
  trailing?: ReactNode
}

/**
 * The chrome every palette row shares: the cursor, the hit area, and
 * the promise that ↵ opens this one.
 *
 * Results and commands look alike on purpose — a reader scanning the
 * list should not have to learn that the top two rows obey different
 * keys than the rest.
 */
export function PaletteRowShell({ isActive, onHover, onSelect, icon, children, trailing }: PaletteRowShellProps) {
  const ref = useScrollIntoView<HTMLDivElement>(isActive)

  return (
    <Flex
      ref={ref}
      role="option"
      aria-selected={isActive}
      onMouseMove={onHover}
      onClick={(event) => onSelect(event.metaKey || event.ctrlKey)}
      position="relative"
      align="flex-start"
      gap="md"
      px="md"
      py="9px"
      cursor="pointer"
      borderRadius="md"
      bg={isActive ? 'surface.subtle' : 'transparent'}
      transition="background 0.1s ease"
    >
      {/* The cursor, not a selection. A filled row would compete with
          the accent the mark already takes; a bar on the edge reads as
          position and nothing else. */}
      <Box
        position="absolute"
        left="0"
        top="7px"
        bottom="7px"
        w="2px"
        borderRadius="pill"
        bg={isActive ? 'accent' : 'transparent'}
      />

      <Box pt="1px">{icon}</Box>

      <Flex direction="column" gap="2px" flex={1} minW={0}>
        {children}
      </Flex>

      <Flex align="center" gap="sm" pt="3px" flexShrink={0}>
        {trailing}
        {/* Only on the row it applies to. The footer says ↵ opens
            something; this says which something. */}
        {isActive && (
          <Flex align="center" gap="xs" display={{ base: 'none', sm: 'flex' }} aria-hidden>
            <Text as="span" fontSize="11px" color="ink.faint">
              Select
            </Text>
            <Kbd>↵</Kbd>
          </Flex>
        )}
      </Flex>
    </Flex>
  )
}
