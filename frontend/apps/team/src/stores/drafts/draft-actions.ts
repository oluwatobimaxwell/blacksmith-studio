import { draftOf } from './draft-of'
import { useDraftsStore } from './drafts-store'

/** Changing and reading a chat's draft from anywhere, a handler or a hook alike, without subscribing to it. */
export const draftActions = {
  get: (id: string) => draftOf(useDraftsStore.getState(), id),
  set: (id: string, text: string) => {
    if (draftOf(useDraftsStore.getState(), id) === text) return
    useDraftsStore.setState(({ drafts: { [id]: _was, ...others } }) => ({
      drafts: text ? { ...others, [id]: text } : others,
    }))
  },
}
