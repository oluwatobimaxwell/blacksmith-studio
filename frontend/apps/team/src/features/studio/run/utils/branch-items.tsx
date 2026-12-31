import { GitBranch } from 'lucide-react'
import type { SwitcherItem } from '@blacksmith/ui-kit'
import { hintOf, iconOf } from '../../components/pane-switcher/utils/switcher-row-parts'
import type { BranchChoice } from './branch-choices'

/** The branch switcher's rows: each branch the chat works on, its own first, by name, with its pull request's number. */
export function branchItems(choices: readonly BranchChoice[]): SwitcherItem[] {
  return choices.map((choice, index) => ({
    id: choice.name,
    // Before its first push the chat's own has no name, and its label already says whose it is.
    label: choice.name || 'This chat’s branch',
    description: index === 0 && choice.name ? 'This chat’s own' : undefined,
    avatar: iconOf(GitBranch),
    trailing: choice.work.prNumber ? hintOf(`#${choice.work.prNumber}`) : undefined,
  }))
}
