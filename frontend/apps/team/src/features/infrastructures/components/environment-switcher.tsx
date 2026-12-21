import { Plus } from 'lucide-react'
import { Switcher, type SwitcherItem } from '@blacksmith/ui-kit'
import type { EnvironmentFace } from '../utils'
import { EnvironmentCardTrigger } from './environment-card-trigger'
import { EnvironmentFilterTrigger } from './environment-filter-trigger'

interface Props {
  current: SwitcherItem
  /** How it stands, under its name. */
  face: EnvironmentFace
  items: SwitcherItem[]
  onSelect: (id: string) => void
  /** Adding one, for those who manage the project. */
  onAdd: (() => void) | null
  /** A filter in a page's head: its dot and name alone. */
  isFilter?: boolean
}

/** The environment open, switched to another as the project switcher switches projects: its mark, its name, how it
 *  stands with the commit it serves, and adding a new one at the foot. */
export function EnvironmentSwitcher({ current, face, items, onSelect, onAdd, isFilter = false }: Props) {
  return (
    <Switcher
      current={current}
      items={items}
      onSelect={(item) => onSelect(item.id)}
      isSearchable={items.length > 6}
      listLabel="Environments"
      emptyText="No other environments yet."
      placement={isFilter ? 'bottom-end' : 'bottom-start'}
      minWidth="260px"
      trigger={
        isFilter ? (
          <EnvironmentFilterTrigger environment={current} face={face} />
        ) : (
          <EnvironmentCardTrigger environment={current} face={face} />
        )
      }
      createAction={
        onAdd
          ? {
              icon: <Plus size={14} aria-hidden />,
              label: 'New environment',
              description: 'Production, staging, a branch, or your own.',
              onClick: onAdd,
            }
          : undefined
      }
    />
  )
}
