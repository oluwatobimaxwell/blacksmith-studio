import type { StudioDraftRow } from '@blacksmith/api'

/** What a sprint still being planned is called, before it has a name too. */
export function draftName(draft: StudioDraftRow): string {
  return draft.name || 'Untitled sprint'
}
