import { PaneSwitcher } from '../../components/pane-switcher'
import type { ShownBranch } from '../hooks/use-shown-branch'
import { branchItems } from '../utils/branch-items'

/** Picks which of the chat's branches Code and Changes read, at the top of their lists. */
export function BranchSwitcher({ branches }: { branches: ShownBranch }) {
  const items = branchItems(branches.choices)
  const current = items.find((item) => item.id === branches.shown.name)
  if (!current) return null
  return <PaneSwitcher items={items} current={current} onChoose={branches.pick} name="Branch" listLabel="Branches" />
}
