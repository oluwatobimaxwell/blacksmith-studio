import type { Deployment, Environment } from '@blacksmith/api'
import { useDeployment } from '@blacksmith/common/queries/deployments'
import { deployOfStep } from '../utils/deploy-of-step'

interface Args {
  projectId: string
  branch: string
  environments: readonly Environment[] | undefined
  /** The deploy it watches; '' for the one it started. */
  deploymentId: string
  at: string | null
}

/** The deploy a step started or watches, kept as it stands by the project's channel; null until there is one. */
export function useDeployStep({ projectId, branch, environments, deploymentId, at }: Args): Deployment | null {
  const watched = useDeployment(projectId, deploymentId || undefined)
  if (deploymentId) return watched.data ?? null
  return deployOfStep(environments, branch, at)
}
