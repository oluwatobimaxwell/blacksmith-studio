import { useLocalStorage } from '@blacksmith/ui-kit'
import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'

const NONE: string[] = []

/** The notes of one kind the next message passes on, kept with the draft under `kind` so a reload keeps them, and read
 *  from `useNotes` as they stand now. A note no longer on the ticket or the chat drops out. */
export function useComposerNotes<T extends { id: string }>(
  target: ChatTarget,
  kind: string,
  useNotes: (target: ChatTarget, options: { enabled: boolean }) => readonly T[],
) {
  const [ids, setIds] = useLocalStorage<string[]>(`studio:${chatOwnerId(target)}:${kind}`, NONE)
  const notes = useNotes(target, { enabled: ids.length > 0 })
  return {
    notes: ids.flatMap((id) => notes.find((note) => note.id === id) ?? []),
    add: (added: readonly string[]) => setIds((was) => [...was, ...added.filter((id) => !was.includes(id))]),
    remove: (id: string) => setIds((was) => was.filter((each) => each !== id)),
    clear: () => setIds(NONE),
  }
}
