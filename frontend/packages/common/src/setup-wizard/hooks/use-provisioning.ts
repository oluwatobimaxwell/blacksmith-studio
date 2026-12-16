import { useEffect, useRef, useState } from 'react'
import { SetupStatusEnum, SetupStepEnum, SnapshotStateEnum } from '@blacksmith/api'
import { useCodebaseAccess } from '../../codebase'
import { useProjectInstallUrl } from '../../github'
import { useJobLog } from '../../queries/job-log'
import { useDetectInstallation, useProject, useRebuildCodebaseAccess, useUpdateProject } from '../../queries/projects'

const SCAFFOLD_KIND = 'scaffold'

/**
 * The two things only we can do, run on arrival: check the reviewer
 * App can reach the repo, then build the sandbox. The one thing that
 * needs them is an install we can't grant ourselves.
 */
export function useProvisioning(projectId: string) {
  const { data: project } = useProject(projectId || undefined)
  const update = useUpdateProject()
  const detect = useDetectInstallation(projectId)
  const installUrl = useProjectInstallUrl(projectId)
  const rebuild = useRebuildCodebaseAccess(projectId)
  const codebase = useCodebaseAccess({ projectId })

  const isInstalled = !!project?.github_installation_id
  const repoFullName = project?.repo_full_name ?? ''
  const snapshotState = codebase.data?.snapshot_state
  const isScaffolding = !!project?.has_scaffold
  const scaffold = useJobLog({ projectId, kind: SCAFFOLD_KIND, enabled: isScaffolding })

  const detectedFor = useRef<string | null>(null)
  const [hasChecked, setChecked] = useState(false)
  useEffect(() => {
    if (!repoFullName || detectedFor.current === repoFullName) return
    detectedFor.current = repoFullName
    if (isInstalled) {
      setChecked(true)
      return
    }
    detect.mutate({ path: { id: projectId } }, { onSettled: () => setChecked(true) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the ref bounds this
  }, [isInstalled, repoFullName, projectId])

  const startedFor = useRef<string | null>(null)
  useEffect(() => {
    if (!isInstalled || !projectId) return
    if (snapshotState !== SnapshotStateEnum.MISSING) return
    if (startedFor.current === projectId) return
    startedFor.current = projectId
    // A project whose first conversation came first has no steps left to move through.
    if (project?.setup_status !== SetupStatusEnum.COMPLETE) {
      update.mutate({ path: { id: projectId }, body: { setup_step: SetupStepEnum.BUILD_SANDBOX } })
    }
    rebuild.mutate({ path: { id: projectId } })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the ref bounds this
  }, [isInstalled, projectId, snapshotState])

  const isReady = snapshotState === SnapshotStateEnum.READY
  const isFailed = snapshotState === SnapshotStateEnum.FAILED

  return {
    repoFullName,
    // Only once we have looked, so the install card doesn't flash at
    // people who need no install.
    needsInstall: !!repoFullName && !isInstalled && hasChecked && !detect.isPending,
    openGithub: () => window.open(installUrl, '_blank', 'noopener,noreferrer'),
    recheck: () => detect.mutate({ path: { id: projectId } }),
    isInstalled,
    isScaffolding,
    console: scaffold,
    isBuilding: isInstalled && !isReady && !isFailed && !detect.isPending,
    isReady,
    isFailed,
    failureReason: codebase.data?.failure_reason ?? '',
    retryBuild: () => rebuild.mutate({ path: { id: projectId } }),
    isRetrying: rebuild.isPending,
    errorMessage: rebuild.errorMessage ?? detect.errorMessage,
  }
}

export type UseProvisioningResult = ReturnType<typeof useProvisioning>
