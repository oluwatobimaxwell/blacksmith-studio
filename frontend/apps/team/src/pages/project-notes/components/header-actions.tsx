import { Plus } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'

interface HeaderActionsProps {
  onAdd: () => void
  isDisabled?: boolean
}

/** Single "Add note" primary action for the notes page header. The
 *  page's own filter segment covers switching between unresolved /
 *  resolved / all — no need for a separate "View resolved" toggle. */
export function HeaderActions({ onAdd, isDisabled = false }: HeaderActionsProps) {
  return (
    <Button
      variant="subtle"
      size="sm"
      leftIcon={<Plus size={14} aria-hidden />}
      onClick={onAdd}
      isDisabled={isDisabled}
    >
      Add note
    </Button>
  )
}
