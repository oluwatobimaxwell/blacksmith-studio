import { Avatar, Flex, Text } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { DocAuthor } from './doc-author'

interface DocBylineProps {
  doc: ProjectDocument
  /** Compact mode for list rows; verbose mode for the detail header. */
  size?: 'sm' | 'md'
}

/**
 * Attribution for a doc — either the agent that stamped it or the
 * teammate who authored / last edited it. Human ownership wins when
 * present (editing a doc reassigns it to the editor), so a doc a person
 * has touched reads as theirs rather than the agent's.
 */
export function DocByline({ doc, size = 'sm' }: DocBylineProps) {
  const human = doc.created_by
  if (human) {
    return <HumanByline name={human.name} avatarUrl={human.avatar_url} size={size} />
  }
  if (doc.created_by_agent_slug) {
    return <DocAuthor agentSlug={doc.created_by_agent_slug} size={size} />
  }
  return null
}

function HumanByline({ name, avatarUrl, size }: { name: string; avatarUrl?: string; size: 'sm' | 'md' }) {
  if (size === 'md') {
    return (
      <Flex align="center" gap="sm">
        <Avatar size="xs" name={name} src={avatarUrl || undefined} />
        <Flex direction="column" gap="0" lineHeight="1.2">
          <Text as="span" fontSize="13px" fontWeight={600} color="ink">
            {name}
          </Text>
          <Text as="span" fontSize="11px" color="ink.faint" letterSpacing="0.02em">
            Teammate
          </Text>
        </Flex>
      </Flex>
    )
  }
  return (
    <Flex align="center" gap="xs">
      <Avatar size="xs" name={name} src={avatarUrl || undefined} />
      <Text as="span" fontSize="11.5px" fontWeight={500} color="ink.muted">
        {name}
      </Text>
    </Flex>
  )
}
