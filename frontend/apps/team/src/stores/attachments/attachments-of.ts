import type { AttachmentsState } from './attachments-store'

/** One empty list for every id, so an empty one keeps its identity between renders. */
const NONE: readonly never[] = []

/** A list's attachments, or none. */
export const attachmentsOf = <T>(state: AttachmentsState, id: string) => (state.lists[id] ?? NONE) as readonly T[]
