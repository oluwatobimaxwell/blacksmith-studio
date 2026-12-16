import type { RefObject } from 'react'
import { SearchX } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { useQuickActionsSearch } from '../hooks/use-quick-actions-search'
import type { QuickAction } from '../utils/quick-action'
import { ActionRow } from './action-row'
import { KeyHint } from './key-hint'
import { PickerEmpty } from './picker-empty'
import { PickerOption } from './picker-option'
import { PickerPanel } from './picker-panel'

interface Props {
  actions: readonly QuickAction[]
  /** The search box, which the popover puts the cursor in as it opens. */
  searchRef: RefObject<HTMLInputElement | null>
  onPick: (action: QuickAction) => void
  onClose: () => void
  /** What the search starts with. */
  initialQuery?: string
}

/** The quick actions, open: a search over them, the ones left by group, and the keys that work. */
export function QuickActionsPanel({ actions, searchRef, onPick, onClose, initialQuery = '' }: Props) {
  const search = useQuickActionsSearch(actions, onPick, onClose, initialQuery)
  return (
    <PickerPanel
      searchRef={searchRef}
      query={search.query}
      onQuery={search.setQuery}
      placeholder="Search actions"
      label="Quick actions"
      listRef={search.listRef}
      hints={
        <>
          <KeyHint keys={['↑', '↓']} label="to move" />
          <KeyHint keys={['↵']} label="to run" />
          <Flex align="center" gap="xs" ml="auto">
            <Text as="span" fontSize="11px" color="ink.faint">
              or type
            </Text>
            <KeyHint keys={['/']} label="in the box" />
          </Flex>
        </>
      }
    >
      {search.isEmpty && (
        <PickerEmpty icon={<SearchX size={18} aria-hidden />}>No action matches “{search.query}”.</PickerEmpty>
      )}
      {search.groups.map(({ group, actions: inGroup }) => (
        <Box key={group} role="group" aria-label={group} pb="xs">
          <Text variant="eyebrow" fontSize="10px" px="sm" pt="sm" pb="xs">
            {group}
          </Text>
          {inGroup.map((action) => {
            const isDisabled = Boolean(action.disabledReason)
            return (
              <PickerOption
                key={action.key}
                isActive={search.isActive(action)}
                isDisabled={isDisabled}
                onMark={() => search.mark(action)}
                onPick={() => onPick(action)}
              >
                <ActionRow
                  icon={action.icon}
                  title={action.title}
                  hint={action.disabledReason ?? action.hint}
                  command={action.command}
                  isDisabled={isDisabled}
                />
              </PickerOption>
            )
          })}
        </Box>
      ))}
    </PickerPanel>
  )
}
