import { forwardRef } from 'react'
import { Box } from '@chakra-ui/react'
import { ChevronDown } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { ScopeOption } from '../hooks/use-github-scopes'
import { ScopeAvatar } from './scope-avatar'

// Must be `forwardRef` and spread incoming props — `ActionMenu`'s
// `MenuButton as={trigger.type}` injects `onClick`, `ref`, and ARIA
// attrs at render-time, and they're what makes the dropdown actually
// open. Plain function components silently swallow them.
interface ScopeTriggerButtonProps {
  scope: ScopeOption
}

export const ScopeTriggerButton = forwardRef<HTMLDivElement, ScopeTriggerButtonProps>(function ScopeTriggerButton(
  { scope, ...rest },
  ref,
) {
  return (
    <Flex
      ref={ref}
      align="center"
      gap="sm"
      px="md"
      h="36px"
      bg="surface.paper"
      border="1px solid"
      borderColor="border.subtle"
      borderRadius="md"
      cursor="pointer"
      transition="border-color 0.14s ease, background 0.14s ease"
      _hover={{ borderColor: 'border', bg: 'surface.subtle' }}
      _focusVisible={{
        outline: '2px solid',
        outlineColor: 'accent',
        outlineOffset: '2px',
      }}
      {...rest}
    >
      <ScopeAvatar scope={scope} size={20} />
      <Text fontSize="13px" color="ink" fontWeight={500} noOfLines={1}>
        {scope.login}
      </Text>
      <Text fontSize="11px" color="ink.muted" letterSpacing="0.02em">
        {scope.kind === 'personal' ? 'Personal' : 'Organization'}
      </Text>
      <Box color="ink.faint" ml="auto">
        <ChevronDown size={14} aria-hidden />
      </Box>
    </Flex>
  )
})
