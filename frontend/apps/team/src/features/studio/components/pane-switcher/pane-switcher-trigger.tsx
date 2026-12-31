import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Box } from '@chakra-ui/react'
import { ChevronsUpDown } from 'lucide-react'
import { Flex, Text } from '@ui-kit/atoms'
import type { SwitcherItem } from '@blacksmith/ui-kit'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  current: SwitcherItem
}

/** A pane switcher's slim one-line trigger: the icon and name of what is shown. Its sub-line shows only in the list. */
export const PaneSwitcherTrigger = forwardRef<HTMLButtonElement, Props>(function PaneSwitcherTrigger(
  { current, ...rest },
  ref,
) {
  return (
    <Flex
      ref={ref}
      as="button"
      type="button"
      align="center"
      gap="xs"
      h="28px"
      px="sm"
      w="full"
      borderRadius="md"
      color="ink.muted"
      textAlign="left"
      _hover={{ bg: 'surface.hover', color: 'ink' }}
      _focusVisible={{ boxShadow: 'outline' }}
      transition="background 0.14s ease, color 0.14s ease"
      {...(rest as Record<string, unknown>)}
    >
      {current.avatar && (
        <Box flexShrink={0} display="flex">
          {current.avatar}
        </Box>
      )}
      <Text fontSize="13px" fontWeight={500} color="ink" noOfLines={1} flex={1} minW={0}>
        {current.label}
      </Text>
      <Box flexShrink={0} display="flex">
        <ChevronsUpDown size={12} aria-hidden />
      </Box>
    </Flex>
  )
})
