import { useMemo } from 'react'
import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'
import { attachmentActions, useAttachments } from '@/stores'
import { composerListId } from '../utils/composer-list-id'

/** The notes of one kind the next message passes on, kept with the draft under `kind` so a reload keeps them, and read
 *  from `useNotes` as they stand now. A note no longer on the ticket or the chat drops out. */
export function useComposerNotes<T extends { id: string }>(
  target: ChatTarget,
  kind: string,
  useNotes: (target: ChatTarget, options: { enabled: boolean }) => readonly T[],
) {
  const listId = composerListId(chatOwnerId(target), kind)
  const ids = useAttachments<string>(listId)
  const notes = useNotes(target, { enabled: ids.length > 0 })
  const picked = useMemo(() => ids.flatMap((id) => notes.find((note) => note.id === id) ?? []), [ids, notes])
  const changes = useMemo(
    () => ({
      add: (added: readonly string[]) =>
        attachmentActions.update<string>(listId, (was) => {
          const fresh = added.filter((id) => !was.includes(id))
          return fresh.length ? [...was, ...fresh] : was
        }),
      remove: (id: string) =>
        attachmentActions.update<string>(listId, (was) => (was.includes(id) ? was.filter((each) => each !== id) : was)),
    }),
    [listId],
  )
  return { notes: picked, ...changes }
}
