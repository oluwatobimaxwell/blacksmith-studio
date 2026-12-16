import type { ProjectBranch } from '@blacksmith/api'

/** The repository's default branch by name, empty until its branches are known. */
export function defaultBranchName(branches: readonly ProjectBranch[] | undefined): string {
  return branches?.find((each) => each.is_default)?.name ?? ''
}
