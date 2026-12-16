import { useMemo } from 'react'
import type { TimelineItem } from '../utils/timeline-types'
import { suggestionNow } from '../utils/suggestion-now'

/** What the developer might send next, as the teammate predicted it after its latest reply: offered in the composer. */
export function useStudioSuggestion(items: readonly TimelineItem[]): string {
  return useMemo(() => suggestionNow(items), [items])
}
