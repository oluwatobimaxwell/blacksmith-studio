import { draftOf } from './draft-of'
import { useDraftsStore } from './drafts-store'

/** A chat's message being written, redrawing only whoever reads it, and only as that chat's draft changes. */
export function useDraft(id: string): string {
  return useDraftsStore((state) => draftOf(state, id))
}
