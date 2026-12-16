import { ChevronDown, GitCommitHorizontal, Layers } from 'lucide-react'
import type { TaskPush } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common/relative-time'
import { ActionMenu, Button, Flex, Text } from '@blacksmith/ui-kit'
import { turnNumber } from '../../utils/turn-number'

interface Props {
  turns: readonly TaskPush[]
  /** The turn shown on its own; null for the whole branch. */
  turn: (TaskPush & { number: number }) | null
  onPick: (id: string | null) => void
}

/** What the Changes page shows: the whole branch, or what one turn pushed, newest first, each by what it was asked. */
export function TurnPicker({ turns, turn, onPick }: Props) {
  return (
    <ActionMenu
      placement="bottom-start"
      trigger={
        <Button
          size="sm"
          variant="subtle"
          w="full"
          justifyContent="space-between"
          rightIcon={<ChevronDown size={13} aria-hidden />}
          leftIcon={turn ? <GitCommitHorizontal size={14} aria-hidden /> : <Layers size={14} aria-hidden />}
          fontWeight={500}
          fontSize="12.5px"
        >
          <Text as="span" flex={1} textAlign="left" noOfLines={1} fontSize="inherit">
            {turn ? `Turn ${turn.number} · ${formatRelativeTime(turn.pushed_at)}` : 'All changes on the branch'}
          </Text>
        </Button>
      }
      listProps={{ maxH: '360px', overflowY: 'auto', w: '320px' }}
      items={[
        { label: 'All changes on the branch', icon: <Layers size={14} aria-hidden />, onClick: () => onPick(null) },
        ...(turns.length > 0 ? [{ divider: true as const }] : []),
        ...turns.map((each, index) => ({
          icon: <GitCommitHorizontal size={14} aria-hidden />,
          onClick: () => onPick(each.id),
          label: (
            <Flex direction="column" minW={0}>
              <Text fontSize="13px" color="ink" fontWeight={each.id === turn?.id ? 600 : 400}>
                Turn {turnNumber(index, turns.length)}
                <Text as="span" color="ink.faint" fontSize="11.5px" fontWeight={400}>
                  {' · '}
                  {formatRelativeTime(each.pushed_at)}
                </Text>
              </Text>
              {each.asked && (
                <Text fontSize="11.5px" color="ink.muted" noOfLines={1}>
                  {each.asked}
                </Text>
              )}
            </Flex>
          ),
        })),
      ]}
    />
  )
}
