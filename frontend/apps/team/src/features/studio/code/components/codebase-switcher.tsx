import { Switcher, type SwitcherItem } from '@blacksmith/ui-kit'
import { CodebaseSwitcherTrigger } from './codebase-switcher-trigger'

interface Props {
  items: SwitcherItem[]
  current: SwitcherItem
  onChoose: (id: string) => void
}

/** Picks the codebase the explorer shows: the repository or one of the chat's Studio apps. */
export function CodebaseSwitcher({ items, current, onChoose }: Props) {
  return (
    <Switcher
      current={current}
      items={items}
      onSelect={(item) => onChoose(item.id)}
      isSearchable={items.length > 6}
      listLabel="Codebases"
      matchWidth
      trigger={<CodebaseSwitcherTrigger current={current} aria-label={`Codebase: ${current.label}`} />}
    />
  )
}
