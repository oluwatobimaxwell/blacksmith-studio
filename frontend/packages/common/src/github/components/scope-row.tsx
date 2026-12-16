import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { ScopeOption } from '../hooks/use-github-scopes'
import { ScopeAvatar } from './scope-avatar'

/** One account in the menu, dotted when it is the one chosen. */
export function ScopeRow({ scope, isSelected }: { scope: ScopeOption; isSelected: boolean }) {
  return (
    <Flex align="center" gap="sm" w="full">
      <ScopeAvatar scope={scope} size={20} />
      <Box flex={1} minW={0}>
        <Text fontSize="13px" color="ink" fontWeight={500} noOfLines={1}>
          {scope.login}
        </Text>
        <Text fontSize="11px" color="ink.muted">
          {scope.kind === 'personal' ? 'Personal' : 'Organization'}
        </Text>
      </Box>
      {isSelected && <Box w="6px" h="6px" borderRadius="full" bg="accent" flexShrink={0} />}
    </Flex>
  )
}
