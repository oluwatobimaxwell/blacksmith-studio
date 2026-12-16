import { useMemo } from 'react'
import { HStack, VStack } from '@chakra-ui/react'
import { Avatar, Text } from '@blacksmith/ui-kit'
import type { Agent } from '@blacksmith/api'
import { PickerMenu } from '../picker-menu'

interface MentionPickerProps {
  query: string
  agents: Agent[]
  onPick: (slug: string) => void
  onDismiss: () => void
}

export function MentionPicker({ query, agents, onPick, onDismiss }: MentionPickerProps) {
  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return agents.slice(0, 6)
    return agents.filter((a) => a.slug.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)).slice(0, 6)
  }, [agents, query])

  return (
    <PickerMenu
      items={candidates}
      keyOf={(agent) => agent.slug}
      query={query}
      emptyText={`No teammates match “${query}”.`}
      onPick={(agent) => onPick(agent.slug)}
      onDismiss={onDismiss}
      renderItem={(agent) => (
        <HStack spacing="sm" flex={1} minW={0}>
          <Avatar src={agent.avatar_url} name={agent.name} size="xs" />
          <VStack align="flex-start" spacing="sm" flex={1} minW={0}>
            <Text fontSize="13px" fontWeight={600} color="ink" noOfLines={1}>
              {agent.name}
            </Text>
            <Text fontSize="11px" color="ink.muted" noOfLines={1}>
              {agent.role}
            </Text>
          </VStack>
          <Text fontSize="11px" color="ink.faint" fontFamily="mono">
            @{agent.slug}
          </Text>
        </HStack>
      )}
    />
  )
}
