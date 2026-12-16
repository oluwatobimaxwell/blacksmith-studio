import type { Deployment } from '@blacksmith/api'

export type StageStatus = 'done' | 'active' | 'failed' | 'waiting'

export interface DeployStage {
  key: string
  label: string
  status: StageStatus
}

/** How each stage's mark is coloured: its tile, and the glyph on it. */
export const STAGE_MARKS: Record<StageStatus, { bg: string; color: string }> = {
  done: { bg: 'success.soft', color: 'success' },
  active: { bg: 'brand.soft', color: 'brand' },
  failed: { bg: 'danger.soft', color: 'danger' },
  waiting: { bg: 'surface.subtle', color: 'ink.faint' },
}

type StageKey = 'download' | 'build' | 'copy' | 'start' | 'live'

/** A deploy's way from download to live, each stage done, under way, where it failed or was stopped, or still to
 *  come; copying staging's data only for one that does. None for a deploy whose runner never said where it got to. */
export function deployStages(
  deployment: Pick<Deployment, 'state' | 'stage' | 'stage_service' | 'copies_staging_data'>,
): DeployStage[] | null {
  if (!deployment.stage) return null
  const order: StageKey[] = [
    'download',
    'build',
    ...(deployment.copies_staging_data ? (['copy'] as const) : []),
    'start',
    'live',
  ]
  const reached = deployment.state === 'succeeded' ? order.length : order.indexOf(deployment.stage as StageKey)
  return order.map((key, index) => ({
    key,
    label: stageLabel(key, deployment),
    status:
      index < reached ? 'done' : index > reached ? 'waiting' : deployment.state === 'running' ? 'active' : 'failed',
  }))
}

function stageLabel(key: StageKey, deployment: Pick<Deployment, 'stage' | 'stage_service'>): string {
  if (key === 'build')
    return deployment.stage === 'build' && deployment.stage_service ? `Build ${deployment.stage_service}` : 'Build'
  return { download: 'Download', copy: "Copy staging's data", start: 'Start', live: 'Live' }[key]
}
