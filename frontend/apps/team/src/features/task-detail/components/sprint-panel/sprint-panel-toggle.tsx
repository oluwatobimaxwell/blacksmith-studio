import { PanelLeft } from 'lucide-react'
import { IconButton } from '@blacksmith/ui-kit'

/** Shows or hides the ticket's sprint down the left of its page. */
export function SprintPanelToggle({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) {
  return (
    <IconButton
      aria-label={isOpen ? 'Hide the sprint' : 'Show the sprint'}
      aria-expanded={isOpen}
      icon={<PanelLeft size={16} aria-hidden />}
      variant="subtle"
      size="sm"
      onClick={onToggle}
    />
  )
}
