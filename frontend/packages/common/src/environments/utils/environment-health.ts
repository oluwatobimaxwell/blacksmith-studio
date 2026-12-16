import type { DeployTarget, EnvironmentKindEnum } from '@blacksmith/api'
import { previewStatus, shortSha, type PreviewStatus } from '../../previews/utils'
import { deploymentStatus } from './deployment-status'
import { deploymentTitle } from './deployment-title'
import { isActionable, type EnvironmentNotice } from './environment-notice'
import { runtimeTrouble } from './runtime-trouble'

/** The kinds the project's deploys go to, and so the ones that need servers. */
const DEPLOYED_KINDS: readonly EnvironmentKindEnum[] = ['production', 'staging', 'feature']
/** The kinds whose refusal is news: one of them that nothing deploys to. A feature environment's only says how it
 *  deploys. */
const REFUSAL_SHOWN_FOR: readonly EnvironmentKindEnum[] = ['production', 'staging']

type HealthInput = Pick<
  DeployTarget,
  'kind' | 'infrastructure' | 'latest' | 'live' | 'runtime' | 'needs_redeploy' | 'deploy_refusal'
>

/** How an environment is, said once for every page: its status in a dot and a word, and what to see beside it. */
export interface EnvironmentHealth {
  status: PreviewStatus
  /** Most urgent first. */
  notices: EnvironmentNotice[]
  /** Something asks someone to act: a failed deploy, what it serves down or degraded, a redeploy waiting, no servers. */
  needsAction: boolean
}

/** How what an environment serves stands, in a dot and a word: taken down, for a branch that was; deploying while a
 *  deploy runs; else down or degraded while what it serves does not all run; else live while something is served,
 *  even after a later deploy failed; else how its newest deploy ended. For an environment, or one branch of a feature
 *  environment. */
export function servedStatus(
  environment: Pick<DeployTarget, 'latest' | 'live' | 'runtime'> & { taken_down_at?: string | null },
): PreviewStatus {
  const { latest, live } = environment
  if (environment.taken_down_at) return previewStatus('taken_down')
  if (latest?.state === 'running' || !live) return deploymentStatus(latest)
  const trouble = runtimeTrouble(environment.runtime)
  return trouble ? previewStatus(trouble.key) : deploymentStatus(live)
}

function healthNotices(environment: HealthInput): EnvironmentNotice[] {
  const { latest, live } = environment
  const notices: EnvironmentNotice[] = []
  if (latest?.state === 'running') {
    notices.push({
      kind: 'deploying',
      tone: 'working',
      text: `Deploying ${shortSha(latest.commit_sha) || deploymentTitle(latest)}`,
      deploymentId: latest.id,
    })
  }
  if (latest?.state === 'failed') {
    notices.push({
      kind: 'failed',
      tone: 'danger',
      text: live ? 'Newest deploy failed, still serving the last good one' : 'Newest deploy failed',
      deploymentId: latest.id,
    })
  }
  const trouble = live && runtimeTrouble(environment.runtime)
  if (trouble)
    notices.push({ kind: trouble.key, tone: trouble.key === 'down' ? 'danger' : 'warning', text: trouble.detail })
  if (environment.needs_redeploy)
    notices.push({ kind: 'redeploy', tone: 'warning', text: 'Changed since its last deploy: redeploy to apply' })
  const refusal = REFUSAL_SHOWN_FOR.includes(environment.kind) ? environment.deploy_refusal : ''
  if (refusal) notices.push({ kind: 'refused', tone: 'muted', text: refusal })
  else if (!environment.infrastructure && DEPLOYED_KINDS.includes(environment.kind)) {
    notices.push({ kind: 'no_servers', tone: 'warning', text: 'Deploys nowhere yet: pick its servers' })
  }
  return notices
}

/** The one reading of an environment's health that the project's dashboard, its Infrastructures and every list of
 *  its environments share. */
export function environmentHealth(environment: HealthInput): EnvironmentHealth {
  const notices = healthNotices(environment)
  return { status: servedStatus(environment), notices, needsAction: notices.some(isActionable) }
}
