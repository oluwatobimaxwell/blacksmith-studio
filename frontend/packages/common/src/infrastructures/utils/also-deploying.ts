import type { DeployTarget, InfrastructureTarget } from '@blacksmith/api'

/** Who else deploys to the infrastructure an environment deploys to: the project's other environments there by name,
 *  then other projects' by project and type, when their record is known. */
export function alsoDeploying(
  environment: Pick<DeployTarget, 'id' | 'infrastructure'>,
  environments: readonly Pick<DeployTarget, 'id' | 'name' | 'infrastructure'>[],
  others: readonly InfrastructureTarget[],
  projectId: string,
): string[] {
  if (!environment.infrastructure) return []
  const ours = environments
    .filter((each) => each.id !== environment.id && each.infrastructure === environment.infrastructure)
    .map((each) => each.name)
  const theirs = others
    .filter((each) => each.project !== projectId)
    .map((each) => `${each.project_name} (${each.kind})`)
  return [...ours, ...theirs]
}
