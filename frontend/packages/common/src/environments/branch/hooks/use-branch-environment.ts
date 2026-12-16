import { useState } from 'react'
import { getErrorMessage } from '@blacksmith/api'
import { previewStatus } from '../../../previews/utils'
import {
  useBranchAccess,
  useDeployBranch,
  useDeployment,
  useEnvironments,
  useTakeDownBranch,
} from '../../../queries/deployments'
import { useBuildLog } from '../../tabs/deployment/hooks/use-build-log'
import { servedStatus } from '../../utils/environment-health'
import { branchEnvironmentOf } from '../utils/branch-environment-of'
import { deployOutcome } from '../utils/deploy-outcome'
import { useConfirmedAction } from '../../../hooks/use-confirmed-action'

/** A branch's feature environment for whoever is reading: how it stands and where it answers, its newest deploy as it
 *  was built, followed live, and deploying it or taking it down once confirmed, for those who may. */
export function useBranchEnvironment(projectId: string, branch: string) {
  const environments = useEnvironments(projectId)
  const environment = branchEnvironmentOf(environments.data, branch)
  const latest = environment?.latest ?? null
  const isTakenDown = !!environment?.taken_down_at
  const build = useBuildLog(useDeployment(projectId, latest?.id).data)
  const access = useBranchAccess(projectId, branch)
  const deploy = useDeployBranch(projectId)
  const takeDown = useTakeDownBranch(projectId)
  const [copiesData, setCopiesData] = useState(false)
  const [rebuilds, setRebuilds] = useState(false)
  const isUp = !!latest && !isTakenDown
  const body = { path: { project_id: projectId }, body: { branch } }
  const failed = deploy.error ?? takeDown.error
  return {
    projectId,
    branch,
    environment,
    status: environment ? servedStatus(environment) : previewStatus('not_deployed'),
    url: environment?.live?.url ?? '',
    /** Something is on the environment now, so deploying it again is a redeploy. */
    isUp,
    /** Start it again from a copy of staging's data, replacing its own; the server copies on a first deploy anyway. */
    copiesData,
    setCopiesData,
    /** Build its images again from scratch, with no build cache. */
    rebuilds,
    setRebuilds,
    /** It has deployed before, so its last deploy shows. */
    hasDeployed: !!latest,
    build,
    /** Why its newest deploy failed, or who stopped it. */
    outcome: deployOutcome(build.deployment),
    isLoading: environments.isPending,
    /** They own work on the branch, or manage the project. */
    canDeploy: !!access.data?.can_deploy,
    isDeploying: deploy.isPending || latest?.state === 'running',
    /** Why the last ask was refused, in the server's words. */
    refusal: failed ? getErrorMessage(failed) : '',
    deploying: useConfirmedAction((done) => {
      takeDown.reset()
      deploy.mutate(
        { path: body.path, body: { branch, copy_data: copiesData, rebuild: rebuilds } },
        {
          onSettled: () => {
            setCopiesData(false)
            setRebuilds(false)
            done()
          },
        },
      )
    }, deploy.isPending),
    takingDown: useConfirmedAction((done) => {
      deploy.reset()
      takeDown.mutate(body, { onSettled: done })
    }, takeDown.isPending),
  }
}

export type BranchEnvironmentModel = ReturnType<typeof useBranchEnvironment>
