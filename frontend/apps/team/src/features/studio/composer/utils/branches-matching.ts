import type { ProjectBranch } from '@blacksmith/api'

/** The branches whose name holds every word searched for, the default first as the list gives it; all of them for no
 *  search. */
export function branchesMatching(branches: readonly ProjectBranch[], query: string): ProjectBranch[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return branches.filter((branch) => words.every((word) => branch.name.toLowerCase().includes(word)))
}
