import { type ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { useScrollIntoView } from '../hooks'

interface PaletteRowShellProps {
  isActive: boolean
  onHover: () => void
  onSelect: (inNewTab: boolean) => void
  icon: ReactNode
  /** The row's one line. */
  children: ReactNode
  /** Faint text at the row's end. */
  trailing?: string
  /** A second line, under the first. */
  below?: ReactNode
}

/** What every palette row shares: the hit area, the cursor, and the icon, line and end text. */
export function PaletteRowShell({
  isActive,
  onHover,
  onSelect,
  icon,
  children,
  trailing,
  below,
}: PaletteRowShellProps) {
  const ref = useScrollIntoView<HTMLDivElement>(isActive)

  return (
    <Box
      ref={ref}
      role="option"
      aria-selected={isActive}
      onMouseMove={onHover}
      onClick={(event) => onSelect(event.metaKey || event.ctrlKey)}
      px="sm"
      py="xs"
      minH="36px"
      cursor="pointer"
      borderRadius="md"
      bg={isActive ? 'surface.subtle' : 'transparent'}
    >
      <Flex align="center" gap="sm" minH="28px">
        <Flex color="ink.faint" flexShrink={0} w="20px" justify="center">
          {icon}
        </Flex>
        <Box flex={1} minW={0}>
          {children}
        </Box>
        {trailing && (
          <Text as="span" fontSize="12px" color="ink.faint" whiteSpace="nowrap" flexShrink={0}>
            {trailing}
          </Text>
        )}
      </Flex>
      {below && (
        <Box pl="28px" pb="2px">
          {below}
        </Box>
      )}
    </Box>
  )
}
