import { Box, HStack } from '@chakra-ui/react'
import { Search } from 'lucide-react'
import { Flex, Text, Tooltip, useNavRailContext } from '@blacksmith/ui-kit'
import { Kbd } from '../../kbd'
import { useSearchLauncher } from '../search-provider'

/**
 * Search, where the nav can see it.
 *
 * Drawn as a field rather than as a nav item on purpose: everything
 * below it in the rail takes you somewhere, and this one opens a
 * place to type. A row that looked like its neighbours would read as
 * a seventh destination. The ⌘K cap is the point of putting it here
 * at all — an icon in the frame's rail could open the palette but had
 * nowhere to say how else to reach it, so nobody learned the
 * shortcut.
 *
 * `isCompact` draws it as the icon alone, for a bar whose page has taken the
 * room the field would fill; `isRound` draws that icon small and round, to sit
 * inside a pill such as a notice in the bar.
 */
export function SearchTrigger({ isCompact = false, isRound = false }: { isCompact?: boolean; isRound?: boolean }) {
  const { isCollapsed } = useNavRailContext()
  const { open } = useSearchLauncher()

  if (isCollapsed || isCompact) {
    return (
      <Tooltip label="Search — ⌘K" placement={isCompact ? 'bottom' : 'right'} openDelay={120}>
        <Flex
          as="button"
          type="button"
          onClick={() => open()}
          aria-label="Search"
          w={isRound ? '32px' : '40px'}
          h={isRound ? '32px' : '40px'}
          mx="auto"
          align="center"
          justify="center"
          borderRadius={isRound ? 'full' : 'md'}
          color="ink.muted"
          _hover={{ bg: 'surface.subtle', color: 'ink' }}
          transition="background 0.15s ease, color 0.15s ease"
        >
          <Search size={16} strokeWidth={1.8} aria-hidden />
        </Flex>
      </Tooltip>
    )
  }

  return (
    <HStack
      as="button"
      type="button"
      onClick={() => open()}
      w="full"
      gap="sm"
      px="9px"
      h="32px"
      borderRadius="md"
      border="1px solid"
      borderColor="border.subtle"
      bg="surface.subtle"
      color="ink.muted"
      cursor="text"
      transition="border-color 0.15s ease, color 0.15s ease"
      _hover={{ borderColor: 'ink.faint', color: 'ink' }}
      _focusVisible={{ outline: 'none', boxShadow: 'focus' }}
    >
      <Search size={14} strokeWidth={2} aria-hidden />
      <Text as="span" flex={1} textAlign="left" fontSize="12px" fontWeight={500} color="inherit">
        Search
      </Text>
      <Box flexShrink={0}>
        <Kbd>⌘K</Kbd>
      </Box>
    </HStack>
  )
}
