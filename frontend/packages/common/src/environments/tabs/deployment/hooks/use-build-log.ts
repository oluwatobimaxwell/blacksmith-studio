import { useMemo } from 'react'
import type { DeploymentDetail } from '@blacksmith/api'
import { deployStages } from '../utils/deploy-stages'
import { errorLines } from '../utils/error-lines'
import { useDeployLogSource } from './use-deploy-log-source'
import { useLogSearch } from './use-log-search'

const NONE: never[] = []

/** A deploy as it was built: its stages, its log to search, copy or download, or pick lines of for the chat, and why
 *  it failed, the reason and the
 *  log's error lines together for copying. */
export function useBuildLog(deployment: DeploymentDetail | undefined) {
  const rawLog = deployment?.log ?? ''
  const all = useMemo(() => (rawLog ? rawLog.replace(/\n$/, '').split('\n') : NONE), [rawLog])
  const log = useLogSearch(all, `deploy-${deployment?.commit_sha.slice(0, 7) ?? ''}.log`)
  const errors = useMemo(() => (deployment?.state === 'failed' ? errorLines(all) : NONE), [deployment?.state, all])
  return {
    deployment,
    stages: deployment ? deployStages(deployment) : null,
    log,
    /** Where its log comes from, for lines picked from it. */
    logSource: useDeployLogSource('build', deployment?.id ?? '', deployment),
    errors,
    failure: [deployment?.error ?? '', ...errors].filter(Boolean).join('\n'),
    isRunning: deployment?.state === 'running',
  }
}

export type BuildLogModel = ReturnType<typeof useBuildLog>
