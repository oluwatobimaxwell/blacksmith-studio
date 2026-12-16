import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface VisibilityChoiceProps {
  isActive: boolean
  onClick: () => void
  icon: ReactNode
  label: string
  hint: string
}

/** One of the two visibility tiles. Tiles rather than a switch: this
 *  is the one setting they can't change from inside the app later. */
export function VisibilityChoice({ isActive, onClick, icon, label, hint }: VisibilityChoiceProps) {
  return (
    <Flex
      as="button"
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      direction="column"
      gap="2px"
      flex={1}
      px="md"
      py="sm"
      textAlign="left"
      borderRadius="md"
      border="1px solid"
      borderColor={isActive ? 'accent' : 'border.subtle'}
      bg={isActive ? 'surface.raised' : 'transparent'}
      transition="border-color 0.14s ease, background 0.14s ease"
      _hover={{ borderColor: isActive ? 'accent' : 'border' }}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
    >
      <Flex align="center" gap="xs" color={isActive ? 'ink' : 'ink.muted'}>
        <Box flexShrink={0}>{icon}</Box>
        <Text fontSize="13px" fontWeight={600}>
          {label}
        </Text>
      </Flex>
      <Text fontSize="11.5px" color="ink.faint">
        {hint}
      </Text>
    </Flex>
  )
}
