import { formatDistanceToNowStrict } from 'date-fns'
import type { RuntimeContainer } from '@blacksmith/api'
import type { LiveDotIntent } from '@blacksmith/ui-kit'

/** How a container is, in a dot and a word: its health check first where it has one. */
export function containerStatus(container: Pick<RuntimeContainer, 'state' | 'health'>): {
  dot: LiveDotIntent
  label: string
} {
  if (container.state === 'running') {
    if (container.health === 'unhealthy') return { dot: 'danger', label: 'Unhealthy' }
    if (container.health === 'starting') return { dot: 'working', label: 'Starting' }
    return { dot: 'success', label: 'Running' }
  }
  if (container.state === 'restarting') return { dot: 'warning', label: 'Restarting' }
  if (container.state === 'exited' || container.state === 'dead') return { dot: 'danger', label: 'Stopped' }
  return { dot: 'pending', label: 'Waiting' }
}

/** How long a running container has been up: "Up 3 hours". Empty when it is not running or Docker gave no time. */
export function containerUptime(container: Pick<RuntimeContainer, 'state' | 'started_at'>): string {
  const started = Date.parse(container.started_at)
  if (container.state !== 'running' || Number.isNaN(started) || started <= 0) return ''
  return `Up ${formatDistanceToNowStrict(started)}`
}

const HEALTH: Record<string, string> = { healthy: 'Healthy', unhealthy: 'Unhealthy', starting: 'Starting' }

/** What its health check says, or that it has none. */
export function containerHealth(container: Pick<RuntimeContainer, 'health'>): string {
  return HEALTH[container.health] ?? 'No health check'
}

/** How it is, in one line: "Running · Healthy · Up 3 hours". */
export function containerSummary(container: Pick<RuntimeContainer, 'state' | 'health' | 'started_at'>): string {
  return [containerStatus(container).label, containerHealth(container), containerUptime(container)]
    .filter(Boolean)
    .join(' · ')
}

/** How a service card or row reads its state: live, or, while its server is offline, unknown with what it last
 *  reported; and the colour its words are in, red for one that is down. */
export function serviceCardStatus(
  container: Pick<RuntimeContainer, 'state' | 'health' | 'started_at'>,
  isStale: boolean,
): { label: string; detail: string; color: string } {
  const status = containerStatus(container)
  return isStale
    ? { label: 'Unknown', detail: `Last ${status.label.toLowerCase()}`, color: 'ink.faint' }
    : {
        label: status.label,
        detail: containerUptime(container),
        color: status.dot === 'danger' ? 'danger' : 'ink.muted',
      }
}
