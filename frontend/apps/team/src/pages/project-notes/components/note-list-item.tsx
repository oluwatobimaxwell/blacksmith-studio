import { HStack, VStack } from '@chakra-ui/react'
import { CheckCircle2 } from 'lucide-react'
import { Avatar, ListRow, Text } from '@blacksmith/ui-kit'
import type { ProjectNote } from '@/api/hooks/projects'
import { formatRelativeTime } from '@/shared/utils'
import { IntentBadge } from './intent-badge'

interface NoteListItemProps {
  note: ProjectNote
  isDimmed?: boolean
  onClick: () => void
}

/**
 * One note as a slim list row (built on the shared `ListRow`). The
 * author's avatar anchors the left; the body leads the middle as a
 * two-line preview with attribution + intent + state + time on a
 * single quiet meta line beneath. Addressed notes carry a completed
 * check in that meta line.
 */
export function NoteListItem({ note, isDimmed = false, onClick }: NoteListItemProps) {
  const author = note.created_by
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onClick()
    }
  }
  return (
    <ListRow
      as="div"
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      isDimmed={isDimmed}
      py="sm"
    >
      <HStack align="flex-start" spacing="sm">
        <Avatar name={author?.name || undefined} src={author?.avatar_url || undefined} size="xs" mt="1px" />
        <VStack align="stretch" spacing="4px" flex={1} minW={0}>
          <Text fontSize="14px" color="ink" lineHeight="1.5" whiteSpace="pre-wrap" noOfLines={2}>
            {note.body}
          </Text>
          <MetaRow note={note} authorName={author?.name} />
        </VStack>
      </HStack>
    </ListRow>
  )
}

function MetaRow({ note, authorName }: { note: ProjectNote; authorName?: string }) {
  const hasIntent = !!note.intent
  const stateLabel = STATE_COPY[note.state ?? 'captured']
  const showState = note.state && note.state !== 'captured'
  const timestamp = formatRelativeTime(note.created_at)
  return (
    <HStack spacing="sm" align="center" flexWrap="wrap">
      <Text fontSize="11.5px" color="ink.muted" fontWeight={500}>
        {authorName || 'System'}
      </Text>
      {hasIntent && <IntentBadge intent={(note.intent ?? '') as never} />}
      {showState && (
        <HStack spacing="3px">
          {note.state === 'addressed' && <CheckCircle2 size={11} aria-hidden color="var(--chakra-colors-accent)" />}
          <Text
            fontSize="10px"
            color={note.state === 'addressed' ? 'accent.text' : 'ink.faint'}
            letterSpacing="0.06em"
            textTransform="uppercase"
            fontWeight={600}
          >
            {stateLabel}
          </Text>
        </HStack>
      )}
      {timestamp && (
        <Text fontSize="11px" color="ink.faint" ml="auto">
          {timestamp}
        </Text>
      )}
    </HStack>
  )
}

const STATE_COPY: Record<string, string> = {
  captured: 'Captured',
  in_brief: 'In brief',
  in_task: 'Linked',
  addressed: 'Resolved',
}
