import { Switcher, type SwitcherItem } from '@blacksmith/ui-kit'
import { PaneSwitcherTrigger } from './pane-switcher-trigger'

interface Props {
  items: SwitcherItem[]
  current: SwitcherItem
  onChoose: (id: string) => void
  /** What one of them is, for the trigger's name: "Codebase", "Branch". */
  name: string
  /** What the list is, for its name: "Codebases", "Branches". */
  listLabel: string
}

/** Picks what a tab's list down the left shows, from its top: the codebase the explorer reads, the branch Code and
 *  Changes read. */
export function PaneSwitcher({ items, current, onChoose, name, listLabel }: Props) {
  return (
    <Switcher
      current={current}
      items={items}
      onSelect={(item) => onChoose(item.id)}
      isSearchable={items.length > 6}
      listLabel={listLabel}
      matchWidth
      trigger={<PaneSwitcherTrigger current={current} aria-label={`${name}: ${current.label}`} />}
    />
  )
}
