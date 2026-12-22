import { Info } from 'lucide-react'
import { DocBarButton } from '../actions/doc-bar-button'

interface Props {
  isOpen: boolean
  onToggle: () => void
}

/** Opens and closes the doc's details beside it, from the page's bar. */
export function DocDetailsToggle({ isOpen, onToggle }: Props) {
  return (
    <DocBarButton
      label={isOpen ? 'Hide details' : 'Show details'}
      icon={<Info size={15} aria-hidden />}
      isActive={isOpen}
      onClick={onToggle}
    />
  )
}
