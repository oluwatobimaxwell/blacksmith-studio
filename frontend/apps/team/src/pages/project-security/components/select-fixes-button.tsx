import { ListChecks } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import type { FixSelection } from '../hooks'

/** At the head of the threats sidebar: Select, to pick fixes and write their tickets together, where that is offered and not
 *  under way. */
export function SelectFixesButton({ selection }: { selection: FixSelection }) {
  if (!selection.canStart || selection.isPicking) return null
  return (
    <Button
      variant="subtle"
      size="sm"
      leftIcon={<ListChecks size={13} aria-hidden />}
      onClick={selection.start}
      flexShrink={0}
    >
      Select
    </Button>
  )
}
