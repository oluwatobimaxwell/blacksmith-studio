import type { DesignNote } from '@blacksmith/api'

/** Who last moved a note, as the card says it: a person by name, or the teammate when nobody is named. */
export function designNoteMover(note: Pick<DesignNote, 'moved_at' | 'moved_by'>): string | null {
  if (!note.moved_at) return null
  return `moved by ${note.moved_by ? note.moved_by.name || 'someone' : 'the agent'}`
}
