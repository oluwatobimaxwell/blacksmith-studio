import { StatusE46Enum, type ArtifactThread } from '@blacksmith/api'
import type { BlockAnchor } from '@blacksmith/ui-kit'
import { pendingSuggestions } from '../../../../comments/utils/pending-suggestions'
import { docChange } from './doc-change'

/** Where each open thread points in the doc, with its pending suggestion: the words it removes and those it puts in. */
export function docAnchors(threads: ArtifactThread[]): BlockAnchor[] {
  return threads.flatMap((thread) => {
    const blockId = (thread.anchor as { block_id?: unknown } | null)?.block_id
    if (thread.status !== StatusE46Enum.OPEN || typeof blockId !== 'string') return []
    const change = docChange(pendingSuggestions(thread)[0]?.change)
    const suggestion = change ? { removal: change.find, insertion: change.replace } : undefined
    return [{ key: thread.id, blockId, quote: thread.quote, suggestion }]
  })
}
