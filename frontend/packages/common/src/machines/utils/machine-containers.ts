import { formatDistanceToNowStrict } from 'date-fns'
import type { Machine } from '@blacksmith/api'

export interface MachineContainer {
  id: string
  name: string
  image: string
  /** Docker's: running, exited, restarting, paused, created, dead. */
  state: string
  /** Docker's health check, when the container has one: healthy, unhealthy, starting. */
  health: string
  started_at: string
  created_at: string
  group: string
  /** Where the group comes from: preview, compose, stack, other, agent. */
  group_kind: string
  service: string
  ports: string[]
}

export interface ContainerGroup {
  key: string
  name: string
  /** What the group is, in a word. */
  kind: string
  containers: MachineContainer[]
  running: number
}

/** The order groups are listed in, and what each kind is called. */
const KINDS: Record<string, { order: number; word: string }> = {
  preview: { order: 0, word: 'Preview' },
  compose: { order: 1, word: 'Compose project' },
  stack: { order: 2, word: 'Stack' },
  other: { order: 3, word: 'Not in a project' },
  agent: { order: 4, word: 'Ours' },
}

const isRunning = (container: MachineContainer) => container.state === 'running'

/** The machine's containers, as its agent last said. */
export function machineContainers(machine: Machine): MachineContainer[] {
  return Array.isArray(machine.containers) ? (machine.containers as MachineContainer[]) : []
}

/** Its containers by the preview, project or stack each belongs to: previews first, running containers first. */
export function containerGroups(containers: readonly MachineContainer[]): ContainerGroup[] {
  const groups = new Map<string, ContainerGroup>()
  for (const container of containers) {
    const kind = KINDS[container.group_kind] ? container.group_kind : 'other'
    const key = `${kind}:${container.group}`
    const group = groups.get(key) ?? {
      key,
      name: container.group || 'Other containers',
      kind: KINDS[kind]!.word,
      containers: [],
      running: 0,
    }
    group.containers.push(container)
    group.running += isRunning(container) ? 1 : 0
    groups.set(key, group)
  }
  const order = (group: ContainerGroup) => KINDS[group.key.split(':')[0]!]!.order
  return [...groups.values()]
    .map((group) => ({
      ...group,
      containers: [...group.containers].sort(
        (a, b) => Number(isRunning(b)) - Number(isRunning(a)) || a.name.localeCompare(b.name),
      ),
    }))
    .sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name))
}

/** How a container is doing, in a few words, and the colour of its dot. */
export function containerState(container: MachineContainer): { label: string; dot: string } {
  if (container.state === 'running') {
    if (container.health === 'unhealthy') return { label: 'Unhealthy', dot: 'danger' }
    if (container.health === 'starting') return { label: 'Starting', dot: 'warning' }
    const since = container.started_at ? ` ${formatDistanceToNowStrict(new Date(container.started_at))}` : ''
    return { label: `Up${since}`, dot: 'success' }
  }
  if (container.state === 'restarting') return { label: 'Restarting', dot: 'warning' }
  if (container.state === 'paused') return { label: 'Paused', dot: 'ink.faint' }
  if (container.state === 'created') return { label: 'Not started', dot: 'ink.faint' }
  return { label: container.state === 'dead' ? 'Dead' : 'Stopped', dot: 'ink.faint' }
}
