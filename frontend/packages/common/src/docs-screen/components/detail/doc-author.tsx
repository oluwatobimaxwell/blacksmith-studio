import { useMemo } from 'react'
import { Avatar, Flex, Text } from '@blacksmith/ui-kit'
import { useAgents } from '../../../agents'

interface DocAuthorProps {
  agentSlug: string
  /** Compact mode for list rows; verbose mode for the detail header. */
  size?: 'sm' | 'md'
}

/** Resolves an agent slug to its live profile (avatar + name) and
 *  renders an avatar-plus-name chip. Used in both the docs list and
 *  the detail header so the byline stays consistent. */
export function DocAuthor({ agentSlug, size = 'sm' }: DocAuthorProps) {
  const { data: agents } = useAgents(undefined)
  const agent = useMemo(() => agents?.find((a) => a.slug === agentSlug) ?? null, [agents, agentSlug])

  const name = agent?.name ?? capitalize(agentSlug)
  const role = agent?.role ?? ''
  const avatarUrl = agent?.avatar_url || undefined

  if (size === 'md') {
    return (
      <Flex align="center" gap="sm">
        <Avatar size="sm" name={name} src={avatarUrl} boxSize="32px" />
        <Flex direction="column" gap="0" lineHeight="1.2">
          <Text as="span" fontSize="13px" fontWeight={600} color="ink">
            {name}
          </Text>
          {role && (
            <Text as="span" fontSize="11px" color="ink.faint" letterSpacing="0.02em">
              {role}
            </Text>
          )}
        </Flex>
      </Flex>
    )
  }

  return (
    <Flex align="center" gap="xs">
      <Avatar size="sm" name={name} src={avatarUrl} boxSize="18px" />
      <Text as="span" fontSize="11.5px" fontWeight={500} color="ink.muted">
        {name}
      </Text>
    </Flex>
  )
}

function capitalize(slug: string): string {
  if (!slug) return 'Author'
  return slug.charAt(0).toUpperCase() + slug.slice(1)
}
