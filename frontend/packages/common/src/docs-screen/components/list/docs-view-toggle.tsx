import { LayoutGrid, List } from 'lucide-react'
import { IconButton, Tooltip } from '@blacksmith/ui-kit'
import type { DocsView } from '../../utils'

interface Props {
  value: DocsView
  onChange: (next: DocsView) => void
  /** `sm` on the row of a page's own head. */
  size?: 'sm' | 'md'
}

/** One button that flips the docs between a list and a grid, showing the view it leads to, as a drive does. */
export function DocsViewToggle({ value, onChange, size = 'md' }: Props) {
  const next: DocsView = value === 'list' ? 'grid' : 'list'
  const label = next === 'grid' ? 'Show as grid' : 'Show as list'
  return (
    <Tooltip label={label} openDelay={300}>
      <IconButton
        aria-label={label}
        icon={next === 'grid' ? <LayoutGrid size={16} aria-hidden /> : <List size={16} aria-hidden />}
        variant="subtle"
        size={size}
        onClick={() => onChange(next)}
      />
    </Tooltip>
  )
}
