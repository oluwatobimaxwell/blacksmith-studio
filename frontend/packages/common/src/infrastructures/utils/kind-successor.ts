import type { DeployTarget } from '@blacksmith/api'

/** Whether the project's deploys of an environment's type go to it, the oldest of its type, and if so which takes them
 *  once it is gone: the next oldest of the type, or none. */
export function kindSuccessor(
  environments: readonly DeployTarget[],
  environment: DeployTarget,
): { isActive: boolean; next: DeployTarget | null } {
  const ofKind = environments.filter((each) => each.kind === environment.kind)
  const isActive = ofKind[0]?.id === environment.id
  return { isActive, next: isActive ? (ofKind[1] ?? null) : null }
}
