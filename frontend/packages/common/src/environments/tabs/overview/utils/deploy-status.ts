import type { Deployment, RuntimeHealth } from '@blacksmith/api'
import type { LiveDotIntent } from '@blacksmith/ui-kit'
import { previewStatus, shortSha } from '../../../../previews/utils'
import { deployStageLabel } from '../../../utils/deploy-stage-label'
import { runtimeTrouble } from '../../../utils/runtime-trouble'

export type DeployTone = 'live' | 'down' | 'degraded' | 'deploying' | 'failed' | 'idle'

/** An environment in one line at the head of its overview, and the deploy that line is about. */
export interface DeployStatus {
  tone: DeployTone
  dot: LiveDotIntent | null
  headline: string
  /** Under the headline: where a running deploy has got to, or why the newest failed. */
  detail: string
  /** The deploy the rest of the block describes: the one served, or the newest when none is. */
  shown: Deployment
}

/** What an environment, by `name`, is doing, said once: deploying, served by a good deploy even after a later one
 *  failed, down or degraded while what it serves does not all run, or none of these. */
export function deployStatus(
  live: Deployment | null,
  latest: Deployment,
  name: string,
  runtime?: RuntimeHealth,
): DeployStatus {
  if (latest.state === 'running') {
    return {
      tone: 'deploying',
      dot: 'working',
      headline: `Deploying ${shortSha(latest.commit_sha) || name}`,
      detail: deployStageLabel(latest),
      shown: latest,
    }
  }
  if (latest.state === 'failed') {
    return {
      tone: 'failed',
      dot: 'danger',
      headline: live ? `The latest deploy failed. ${name} still serves the one before.` : 'The latest deploy failed.',
      detail: latest.error,
      shown: live ?? latest,
    }
  }
  if (live) {
    const trouble = runtimeTrouble(runtime)
    if (!trouble) return { tone: 'live', dot: 'success', headline: `${name} is live`, detail: '', shown: live }
    const look = previewStatus(trouble.key)
    return {
      tone: trouble.key,
      dot: look.dot,
      headline: `${name} is ${look.label.toLowerCase()}`,
      detail: trouble.detail,
      shown: live,
    }
  }
  return {
    tone: 'idle',
    dot: null,
    headline: `Nothing is live on ${name}`,
    detail: latest.state === 'stopped' ? 'The last deploy was stopped.' : '',
    shown: latest,
  }
}

/** The colour of the line under the headline: what went wrong in its colour, else quiet. */
export const DETAIL_COLOR: Record<DeployTone, string> = {
  live: 'ink.muted',
  deploying: 'ink.muted',
  idle: 'ink.muted',
  failed: 'danger',
  down: 'danger',
  degraded: 'warning',
}

/** The Deploy button's word for how it is: again after one failed. */
export function deployLabel(status: Pick<DeployStatus, 'tone'> | null): string {
  return status?.tone === 'failed' ? 'Deploy again' : 'Deploy'
}

/** When the newest deploy started, in seconds since the epoch, while it still runs; none otherwise. */
export function runningSince(latest: Pick<Deployment, 'state' | 'created_at'> | null): number | null {
  return latest?.state === 'running' ? Date.parse(latest.created_at) / 1000 : null
}
