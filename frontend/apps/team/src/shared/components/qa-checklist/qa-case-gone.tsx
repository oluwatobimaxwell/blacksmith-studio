import { SearchX } from 'lucide-react'
import { EmptyState } from '@blacksmith/ui-kit'

/** A case the panel was opened on that the checklist no longer has. */
export function QaCaseGone() {
  return (
    <EmptyState
      icon={<SearchX size={20} aria-hidden />}
      title="This test case is gone"
      description="It is no longer on this ticket's checklist. Pick another one from the list."
    />
  )
}
