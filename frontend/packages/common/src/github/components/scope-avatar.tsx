import { Building2, User } from 'lucide-react'
import { Avatar, Flex } from '@blacksmith/ui-kit'
import type { ScopeOption } from '../hooks/use-github-scopes'

/** The account's picture, or a person or building when it has none. */
export function ScopeAvatar({ scope, size }: { scope: ScopeOption; size: number }) {
  if (scope.avatarUrl) {
    return <Avatar src={scope.avatarUrl} name={scope.login} boxSize={`${size}px`} />
  }
  const Icon = scope.kind === 'personal' ? User : Building2
  return (
    <Flex
      w={`${size}px`}
      h={`${size}px`}
      borderRadius="full"
      bg="surface.subtle"
      align="center"
      justify="center"
      color="ink.muted"
      flexShrink={0}
    >
      <Icon size={Math.round(size * 0.6)} aria-hidden />
    </Flex>
  )
}
