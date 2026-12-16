import { createElement } from 'react'
import { GitBranch } from 'lucide-react'
import type { ProjectBranch } from '@blacksmith/api'
import type { SelectFieldOption } from '@blacksmith/ui-kit'
import { defaultBranchName } from './default-branch-name'

/** The branches an environment can deploy: the repository's default first, named, then the rest; and the one it names
 *  already, should it be gone from the repository. */
export function branchOptions(branches: readonly ProjectBranch[], current: string): SelectFieldOption[] {
  const leading = createElement(GitBranch, { size: 13, 'aria-hidden': true })
  const fallback = defaultBranchName(branches)
  const others = branches.filter((each) => !each.is_default).map((each) => each.name)
  const names = current && !branches.some((each) => each.name === current) ? [current, ...others] : others
  return [
    {
      value: '',
      label: fallback ? `${fallback} (the default branch)` : 'The default branch',
      description: 'Follows the repository: if its default branch changes, so does this.',
      leading,
    },
    ...names.map((name) => ({ value: name, label: name, leading })),
  ]
}
