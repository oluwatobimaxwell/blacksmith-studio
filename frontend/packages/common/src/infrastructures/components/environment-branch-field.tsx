import type { UseFormRegisterReturn } from 'react-hook-form'
import { SelectField } from '@blacksmith/ui-kit'
import type { EnvironmentKindBranchModel } from '../hooks/use-environment-kind-branch'

interface Props {
  choice: EnvironmentKindBranchModel
  field: UseFormRegisterReturn<'branch'>
}

/** The branch an environment deploys, picked from the repository's; none to pick for a feature environment. */
export function EnvironmentBranchField({ choice, field }: Props) {
  return (
    <SelectField
      label="Branch"
      helper={
        choice.canPickBranch
          ? 'What its deploys take. Each deploy takes the branch as it is then.'
          : 'Each feature environment deploys its own branch, so there is none to pick here.'
      }
      options={choice.branchOptions}
      isDisabled={!choice.canPickBranch || choice.isLoadingBranches}
      searchPlaceholder="Find a branch"
      {...field}
    />
  )
}
