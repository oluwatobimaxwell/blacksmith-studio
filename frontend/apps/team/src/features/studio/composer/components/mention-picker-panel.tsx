import type { RefObject } from 'react'
import { SearchX } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { PickerSkeleton } from '@/shared/components/picker-skeleton'
import type { CodebaseSource } from '@blacksmith/common/queries/projects'
import { useMentionSearch, type MentionAdds } from '../hooks/use-mention-search'
import { KeyHint } from './key-hint'
import { MentionLine } from './mention-line'
import { PickerEmpty } from './picker-empty'
import { PickerOption } from './picker-option'
import { PickerPanel } from './picker-panel'

interface Props {
  projectId: string
  source: CodebaseSource
  canPickTicket: boolean
  searchRef: RefObject<HTMLInputElement | null>
  adds: MentionAdds
  onClose: () => void
}

/** What an `@` opens: one search over the codebase, the open tickets and the artifacts, grouped by where each lives.
 *  One picked goes with the next message as its card. */
export function MentionPickerPanel({ projectId, source, canPickTicket, searchRef, adds, onClose }: Props) {
  const search = useMentionSearch(projectId, source, canPickTicket, adds, onClose)
  return (
    <PickerPanel
      searchRef={searchRef}
      query={search.query}
      onQuery={search.setQuery}
      placeholder="Search code, tickets and artifacts"
      label="Mention"
      listRef={search.listRef}
      hints={
        <>
          <KeyHint keys={['↑', '↓']} label="to move" />
          <KeyHint keys={['↵']} label="to add" />
          <KeyHint keys={['⇥']} label="to open a folder" />
        </>
      }
    >
      {search.isLoading && <PickerSkeleton rows={5} />}
      {!search.isLoading && search.isEmpty && (
        <PickerEmpty icon={<SearchX size={18} aria-hidden />}>Nothing matches “{search.query}”.</PickerEmpty>
      )}
      {search.groups.map((group) => (
        <Box key={group.label} role="group" aria-label={group.label} pb="xs">
          <Text variant="eyebrow" fontSize="10px" px="sm" pt="sm" pb="xs">
            {group.label}
          </Text>
          {group.items.map((item) => (
            <PickerOption
              key={item.key}
              isActive={search.isActive(item)}
              onMark={() => search.mark(item)}
              onPick={() => search.enter(item)}
            >
              <MentionLine item={item} folder={search.folder} />
            </PickerOption>
          ))}
        </Box>
      ))}
    </PickerPanel>
  )
}
