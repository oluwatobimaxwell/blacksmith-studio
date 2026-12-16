import type { LiveDotIntent } from '@blacksmith/ui-kit'

/** Every status a preview, a deployment or a service can be in. One
 *  word for each, so the header, the sidebar and a row never disagree. */
export type PreviewStatusKey =
  | 'not_deployed'
  | 'unavailable'
  | 'queued'
  | 'building'
  | 'starting'
  | 'live'
  | 'degraded'
  | 'down'
  | 'asleep'
  | 'failed'
  | 'skipped'
  | 'replaced'
  | 'running'
  | 'unhealthy'
  | 'stopped'
  | 'taken_down'

export interface PreviewStatus {
  key: PreviewStatusKey
  label: string
  /** None for a resting state that needs no attention. */
  dot: LiveDotIntent | null
}

const LOOKS: Record<PreviewStatusKey, Omit<PreviewStatus, 'key'>> = {
  not_deployed: { label: 'Not deployed', dot: null },
  unavailable: { label: 'Unavailable', dot: 'warning' },
  queued: { label: 'Queued', dot: 'pending' },
  building: { label: 'Building', dot: 'working' },
  starting: { label: 'Starting', dot: 'working' },
  live: { label: 'Live', dot: 'success' },
  degraded: { label: 'Degraded', dot: 'warning' },
  down: { label: 'Down', dot: 'danger' },
  asleep: { label: 'Asleep', dot: null },
  failed: { label: 'Failed', dot: 'danger' },
  skipped: { label: 'Skipped', dot: null },
  replaced: { label: 'Replaced', dot: null },
  running: { label: 'Running', dot: 'success' },
  unhealthy: { label: 'Unhealthy', dot: 'danger' },
  stopped: { label: 'Stopped', dot: null },
  taken_down: { label: 'Taken down', dot: null },
}

export function previewStatus(key: PreviewStatusKey): PreviewStatus {
  return { key, ...LOOKS[key] }
}
