import { useMemo, useState } from 'react'
import {
  useCodebaseAccess,
  useProbeCodebaseAccess,
  useRebuildCodebaseAccess,
  useRemoveCodebaseAccess,
  type CodebaseAccessStatus,
  type CodebaseProbeResult,
} from '@/api/hooks/projects'
import { useGithubStatus, type UseGithubStatusResult } from '@/api/hooks/github'

export type GateStatus = 'pending' | 'ok' | 'fail'

export interface CodebaseGate {
  key: 'repo' | 'app' | 'snapshot'
  label: string
  description: string
  status: GateStatus
}

export interface UseCodebaseAccessSectionResult {
  status: CodebaseAccessStatus | undefined
  isLoading: boolean
  errorMessage: string | null

  gates: CodebaseGate[]
  isReady: boolean
  /** True when the GitHub side (OAuth + App + repo accessible) is
   *  fully wired up. Drives the rebuild/probe action buttons —
   *  there's no point trying to clone or list_dir a repo we can't
   *  reach. */
  isGithubReady: boolean

  isRebuilding: boolean
  rebuild: () => void
  rebuildError: string | null

  /** True when there's a clone to remove (anything other than
   *  the "never built" state). Drives whether the Remove action shows. */
  canRemove: boolean
  isRemoving: boolean
  remove: () => void
  removeError: string | null

  probeResult: CodebaseProbeResult | null
  isProbing: boolean
  probe: () => void
  probeError: string | null
  resetProbe: () => void
}

export function useCodebaseAccessSection(projectId: string | undefined): UseCodebaseAccessSectionResult {
  const query = useCodebaseAccess({ projectId })
  const github = useGithubStatus(projectId)
  const rebuildMutation = useRebuildCodebaseAccess(projectId)
  const removeMutation = useRemoveCodebaseAccess(projectId)
  const probeMutation = useProbeCodebaseAccess(projectId)
  const [probeResult, setProbeResult] = useState<CodebaseProbeResult | null>(null)

  const status = query.data
  const isRebuilding = rebuildMutation.isPending || status?.snapshot_state === 'pending'

  const gates = useMemo<CodebaseGate[]>(
    () =>
      buildGates({
        codebase: status,
        github,
        isLoading: query.isLoading || github.isLoading,
      }),
    [status, github, query.isLoading, github.isLoading],
  )

  const snapshotReady = status?.snapshot_state === 'ready'
  const isReady = github.isConnected && snapshotReady

  return {
    status,
    isLoading: query.isLoading || github.isLoading,
    errorMessage: query.errorMessage,

    gates,
    isReady,
    isGithubReady: github.isConnected,

    isRebuilding,
    rebuild: () => {
      if (!projectId) return
      rebuildMutation.mutate({ path: { id: projectId } })
    },
    rebuildError: rebuildMutation.errorMessage,

    canRemove: !!status?.snapshot_state && status.snapshot_state !== 'missing',
    isRemoving: removeMutation.isPending,
    remove: () => {
      if (!projectId) return
      removeMutation.mutate({ path: { id: projectId } })
    },
    removeError: removeMutation.errorMessage,

    probeResult,
    isProbing: probeMutation.isPending,
    probe: () => {
      if (!projectId) return
      probeMutation.mutate({ path: { id: projectId } }, { onSuccess: (data) => setProbeResult(data) })
    },
    probeError: probeMutation.errorMessage,
    resetProbe: () => setProbeResult(null),
  }
}

function buildGates({
  codebase,
  github,
  isLoading,
}: {
  codebase: CodebaseAccessStatus | undefined
  github: UseGithubStatusResult
  isLoading: boolean
}): CodebaseGate[] {
  const githubPending = github.raw === undefined

  const repoState: GateStatus = (() => {
    if (isLoading && githubPending) return 'pending'
    if (!github.hasRepo) return 'fail'
    return github.isRepoAccessible ? 'ok' : 'fail'
  })()

  const appState: GateStatus = (() => {
    if (isLoading && githubPending) return 'pending'
    return github.hasApp ? 'ok' : 'fail'
  })()

  const snapshotState: GateStatus = (() => {
    if (isLoading && codebase === undefined) return 'pending'
    if (codebase?.snapshot_state === 'ready') return 'ok'
    if (codebase?.snapshot_state === 'pending') return 'pending'
    return 'fail'
  })()

  return [
    {
      key: 'repo',
      label: 'Repository linked',
      description: 'The project knows which GitHub repo to read from, and the App can still reach it.',
      status: repoState,
    },
    {
      key: 'app',
      label: 'Reviewer App installed',
      description:
        'The reviewer App is on the repo. Building the Code Sandbox, branches and pull requests all go through it, so nobody has to stay signed in.',
      status: appState,
    },
    {
      key: 'snapshot',
      label: 'Code Sandbox built',
      description: 'A copy of your repo is built on our servers. Agents read it when they answer questions.',
      status: snapshotState,
    },
  ]
}
