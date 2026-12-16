import { Undo2 } from 'lucide-react'
import type { TaskPush } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common/relative-time'
import { Button, ConfirmModal, Flex, Text } from '@blacksmith/ui-kit'
import type { UndoTurn } from '../../hooks/use-undo-turn'

interface Props {
  turn: TaskPush & { number: number }
  undo: UndoTurn
  /** Who is asked to undo it; null where the reader may not chat. */
  teammateName: string | null
}

/** Over the diffs while one turn is shown: which turn, what it was asked, and undoing it. */
export function TurnBanner({ turn, undo, teammateName }: Props) {
  return (
    <Flex
      align="center"
      gap="md"
      px="md"
      py="sm"
      borderRadius="md"
      bg="surface.subtle"
      border="1px solid"
      borderColor="border.subtle"
    >
      <Flex direction="column" minW={0} flex={1}>
        <Text fontSize="12.5px" fontWeight={600} color="ink">
          What turn {turn.number} changed
          <Text as="span" fontWeight={400} color="ink.faint" fontSize="11.5px">
            {' · '}
            {formatRelativeTime(turn.pushed_at)}
          </Text>
        </Text>
        {turn.asked && (
          <Text fontSize="12px" color="ink.muted" noOfLines={1} title={turn.asked}>
            “{turn.asked}”
          </Text>
        )}
      </Flex>
      {teammateName && (
        <>
          <Button
            size="xs"
            variant="secondary"
            leftIcon={<Undo2 size={12} aria-hidden />}
            onClick={undo.confirm.onOpen}
            flexShrink={0}
          >
            Undo this turn
          </Button>
          <ConfirmModal
            isOpen={undo.confirm.isOpen}
            onClose={undo.confirm.onClose}
            onConfirm={() => undo.send(turn.id)}
            isLoading={undo.isSending}
            title={`Undo turn ${turn.number}?`}
            description={`${teammateName} reverts what this turn pushed, keeps the work from later turns, and pushes. It shows in the chat as a turn of its own, so nothing is lost.`}
            confirmLabel="Undo this turn"
          />
        </>
      )}
    </Flex>
  )
}
