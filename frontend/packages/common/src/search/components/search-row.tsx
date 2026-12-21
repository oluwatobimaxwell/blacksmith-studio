import { Search } from 'lucide-react'
import { NavItem } from '@blacksmith/ui-kit'
import { Kbd } from '../../kbd'
import { useSearchLauncher } from '../search-provider'

/** Search as a row among a sidebar's pages, saying how else to reach it. */
export function SearchRow() {
  const { open } = useSearchLauncher()
  return (
    <NavItem
      as="button"
      w="full"
      onClick={() => open()}
      tone="canvas"
      icon={<Search size={16} />}
      label="Search"
      badge={<Kbd>⌘K</Kbd>}
    />
  )
}
