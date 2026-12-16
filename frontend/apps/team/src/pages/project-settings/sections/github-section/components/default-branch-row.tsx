import { SettingsCard } from '@blacksmith/ui-kit'
import { useProjectBranches } from '@/api/hooks/projects'
import { BRAND_NAME } from '@/shared/brand'
import { DefaultBranchChip } from './default-branch-chip'

/** The branch pull requests go to: GitHub's default for the repository. */
export function DefaultBranchRow({ projectId }: { projectId: string }) {
  const { data, isLoading, isError } = useProjectBranches(projectId)
  return (
    <SettingsCard
      title="Default branch"
      description={`Where ${BRAND_NAME} opens pull requests. Change the default on GitHub to change it here.`}
      action={<DefaultBranchChip branch={data?.find((b) => b.is_default)} isLoading={isLoading} isError={isError} />}
    />
  )
}
