import type { DraftsState } from './drafts-store'

/** A chat's draft, or nothing written. */
export const draftOf = (state: DraftsState, id: string) => state.drafts[id] ?? ''
