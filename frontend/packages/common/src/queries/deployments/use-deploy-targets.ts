import {
  deploymentsTargetsCreateMutation,
  deploymentsTargetsDeployCreateMutation,
  deploymentsTargetsDeploymentsRetrieveOptions,
  deploymentsTargetsDeploymentsRetrieveQueryKey,
  deploymentsTargetsDestroyMutation,
  deploymentsTargetsListOptions,
  deploymentsTargetsListQueryKey,
  deploymentsTargetsOverridesPartialUpdateMutation,
  deploymentsTargetsPartialUpdateMutation,
  deploymentsTargetsRedeployCreateMutation,
  deploymentsTargetsVariablesCreateMutation,
  deploymentsTargetsVariablesResolvedRetrieveOptions,
  deploymentsTargetsVariablesResolvedRetrieveQueryKey,
  deploymentsTargetsVariablesImportCreateMutation,
  deploymentsTargetsVariablesRetrieveOptions,
  deploymentsTargetsVariablesRetrieveQueryKey,
  useApiMutation,
  useApiQuery,
  type DeployTarget,
  type TargetDeployListing,
} from '@blacksmith/api'
import { useQueryClient } from '@tanstack/react-query'
import type { DeployEvent } from '../../live/deploys'
import { ChannelKind, EventType, useChannelEvent } from '../../realtime'
import { patchOrReadAgain } from '../patch-or-read-again'
import { deploySetupQueryKeys } from './deployment-query-keys'
import { useLiveEnvironmentList } from './use-live-environment-list'
import { withDeployment } from './with-deployment'

/** What a change to a project's environments shows in: their list, and the setup that names them. Also what a server
 *  removed shows in, as an environment deploys nowhere once its last server goes. */
export function projectEnvironmentQueryKeys(projectId: string) {
  return [deploymentsTargetsListQueryKey({ path: { project_id: projectId } }), ...deploySetupQueryKeys(projectId)]
}

/** The environments the project's people made, production first, kept as they stand by the project's channel. */
export function useProjectEnvironments(projectId: string) {
  const options = deploymentsTargetsListOptions({ path: { project_id: projectId } })
  const query = useApiQuery({ ...options, enabled: !!projectId })
  useLiveEnvironmentList<DeployTarget>(projectId, options.queryKey)
  return query
}

/** Add an environment: its name and type. */
export function useAddProjectEnvironment(projectId: string) {
  return useApiMutation({
    ...deploymentsTargetsCreateMutation(),
    invalidateKeys: projectEnvironmentQueryKeys(projectId),
  })
}

/** Rename an environment, or give it another type. */
export function useChangeProjectEnvironment(projectId: string) {
  return useApiMutation({
    ...deploymentsTargetsPartialUpdateMutation(),
    invalidateKeys: projectEnvironmentQueryKeys(projectId),
  })
}

/** Remove an environment, with its overrides and variables. */
export function useRemoveProjectEnvironment(projectId: string) {
  return useApiMutation({
    ...deploymentsTargetsDestroyMutation(),
    invalidateKeys: projectEnvironmentQueryKeys(projectId),
  })
}

/** Deploy again what an environment deploys to, where it runs what it was before a setting changed. */
export function useRedeployProjectEnvironment(projectId: string) {
  return useApiMutation({
    ...deploymentsTargetsRedeployCreateMutation(),
    invalidateKeys: projectEnvironmentQueryKeys(projectId),
  })
}

/** Set what an environment does differently from the project; a key given as null goes back to the project's. */
export function useSaveEnvironmentOverrides(projectId: string) {
  return useApiMutation({
    ...deploymentsTargetsOverridesPartialUpdateMutation(),
    invalidateKeys: projectEnvironmentQueryKeys(projectId),
  })
}

/** What a change to an environment's variables shows in: its listing and what they resolve to, and the
 *  environments, which say whether one needs deploying again. */
export function targetVariableQueryKeys(projectId: string, targetId: string) {
  const path = { project_id: projectId, target_id: targetId }
  return [
    deploymentsTargetsVariablesRetrieveQueryKey({ path }),
    deploymentsTargetsVariablesResolvedRetrieveQueryKey({ path }),
    ...projectEnvironmentQueryKeys(projectId),
  ]
}

/** An environment's variables with references, as its deploys would write them: each resolved, hidden for a secret,
 *  or why it cannot be. Asked for only when `hasReferences`, so a page with none reads nothing more. */
export function useResolvedTargetVariables(projectId: string, targetId: string, hasReferences: boolean) {
  return useApiQuery({
    ...deploymentsTargetsVariablesResolvedRetrieveOptions({
      path: { project_id: projectId, target_id: targetId || 'none' },
    }),
    enabled: !!projectId && !!targetId && hasReferences,
  })
}

/** The variables an environment reads: the shared ones, and its own, which everything it deploys reads over them. */
export function useTargetVariables(projectId: string, targetId: string) {
  return useApiQuery({
    ...deploymentsTargetsVariablesRetrieveOptions({ path: { project_id: projectId, target_id: targetId || 'none' } }),
    enabled: !!projectId && !!targetId,
  })
}

export function useCreateTargetVariable(projectId: string, targetId: string) {
  return useApiMutation({
    ...deploymentsTargetsVariablesCreateMutation(),
    invalidateKeys: targetVariableQueryKeys(projectId, targetId),
  })
}

/** Add or update an environment's variables from the text of a `.env` file. */
export function useImportTargetVariables(projectId: string, targetId: string) {
  return useApiMutation({
    ...deploymentsTargetsVariablesImportCreateMutation(),
    invalidateKeys: targetVariableQueryKeys(projectId, targetId),
  })
}

/** An environment's newest deploys, and those it serves now: a deploy it lists kept as it stands from the project's
 *  channel, read again when one starts or ends, as what it serves may change. */
export function useTargetDeployments(projectId: string, targetId: string) {
  const queryClient = useQueryClient()
  const options = deploymentsTargetsDeploymentsRetrieveOptions({
    path: { project_id: projectId, target_id: targetId || 'none' },
  })
  const query = useApiQuery({ ...options, enabled: !!projectId && !!targetId })
  const readAgain = () => void query.refetch()
  useChannelEvent<DeployEvent>(ChannelKind.Project, targetId ? projectId : '', EventType.Deploy, {
    onMessage: ({ deployment }) =>
      patchOrReadAgain<TargetDeployListing>(
        queryClient,
        options.queryKey,
        (held) => {
          const deployments = withDeployment(held.deployments, deployment)
          return deployments && { ...held, deployments }
        },
        readAgain,
      ),
    onRejoin: readAgain,
  })
  return query
}

/** Deploy an environment's branch: its deploys, and whether it needs deploying again, then show it. */
export function useDeployTarget(projectId: string, targetId: string) {
  return useApiMutation({
    ...deploymentsTargetsDeployCreateMutation(),
    invalidateKeys: [
      deploymentsTargetsDeploymentsRetrieveQueryKey({ path: { project_id: projectId, target_id: targetId } }),
      ...projectEnvironmentQueryKeys(projectId),
    ],
  })
}
