import { ArtifactSuggestionStatusEnum, type ArtifactThread } from '@blacksmith/api'

/** A thread's suggestions still waiting to be accepted or rejected. */
export function pendingSuggestions(thread: ArtifactThread) {
  return thread.suggestions.filter((suggestion) => suggestion.status === ArtifactSuggestionStatusEnum.PENDING)
}
