import { chatOwnerId, useChatPushes } from '@/api/hooks/chat'
import { studioActions, useStudioView } from '@/stores'
import { turnNumber } from '../utils/turn-number'
import { type StudioBranch } from '../../utils/studio-branch'
import { useStudioCode } from '../../code/hooks/use-studio-code'
import { useUndoTurn } from './use-undo-turn'
import { useViewedFiles } from './use-viewed-files'

/**
 * The change, file by file: the whole branch, or one turn's push on its own; the files it touches, and the one whose
 * diff is shown alone, both kept with the chat's view; which of them have been read; and undoing the turn shown.
 */
export function useChangesView(work: StudioBranch, teammateName: string) {
  const id = chatOwnerId(work.target)
  const diff = useStudioView(id, 'diff')
  const shownTurn = useStudioView(id, 'turn')
  // Each turn pushed on its own.
  const pushes = useChatPushes(work.target, { enabled: Boolean(work.branch) })
  const turns = pushes.data ?? []
  const turnIndex = turns.findIndex((each) => each.id === shownTurn)
  const turn = turnIndex === -1 ? null : (turns[turnIndex] ?? null)
  const code = useStudioCode(work, turn?.id ?? null)
  return {
    files: code.files,
    isLoading: code.isLoading,
    /** Nothing on the branch yet: the whole branch, read, has no changed files. */
    isEmpty: !code.isLoading && code.files.length === 0 && !turn,
    path: diff || null,
    show: (path: string | null) => studioActions.update(id, { diff: path ?? '' }),
    turns,
    /** The turn shown on its own, and its number; none for the whole branch. */
    turn: turn ? { ...turn, number: turnNumber(turnIndex, turns.length) } : null,
    showTurn: (turnId: string | null) => studioActions.update(id, { turn: turnId ?? '', diff: '' }),
    viewed: useViewedFiles(id, code.files),
    undo: useUndoTurn(work.target, teammateName),
  }
}

export type ChangesView = ReturnType<typeof useChangesView>
