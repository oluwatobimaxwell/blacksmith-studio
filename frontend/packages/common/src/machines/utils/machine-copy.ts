import { format, formatDistanceToNowStrict } from 'date-fns'
import type { Machine } from '@blacksmith/api'
import { formatBytes } from '@blacksmith/ui-kit'
import type { ChecklistItem } from '../../checklist'

type Intent = 'success' | 'neutral' | 'warning'

/** What a machine's agent says it is. */
export interface MachineFacts {
  os?: string
  kernel?: string
  arch?: string
  hostname?: string
  docker?: string
  agent?: string
  cpus?: number
  memory_bytes?: number
}

interface Usage {
  load?: number
  memory_free_bytes?: number
  disk_free_bytes?: number
  disk_total_bytes?: number
  containers?: number
}

interface Reach {
  http?: boolean
  https?: boolean
  checked_at?: string
}

const factsOf = (machine: Machine) => machine.facts as MachineFacts
const usageOf = (machine: Machine) => machine.usage as Usage
const reachOf = (machine: Machine) => machine.reach as Reach
const ago = (iso: string) => `${formatDistanceToNowStrict(new Date(iso))} ago`
// pluralize writes an all-caps word's plural as "CPUS".
export const cpusText = (cpus: number) => `${cpus} ${cpus === 1 ? 'CPU' : 'CPUs'}`

/** How a machine's state reads: a few words, its badge, and the colour of the dot beside its name. */
export function machineState(machine: Machine): { label: string; intent: Intent; dot: string } {
  if (machine.state === 'online') return { label: 'Online', intent: 'success', dot: 'success' }
  if (machine.state === 'waiting')
    return { label: 'Waiting for you to run the command', intent: 'warning', dot: 'warning' }
  const seen = machine.last_seen_at ? `, last seen ${ago(machine.last_seen_at)}` : ''
  return { label: `Offline${seen}`, intent: 'neutral', dot: 'ink.faint' }
}

/** What it is, in a line: "Ubuntu 24.04 · x86_64 · 4 CPUs · 8.0 GB · Docker 27.3.1". Empty before it joins. */
export function machineFactsLine(machine: Machine): string {
  const facts = factsOf(machine)
  const cpus = facts.cpus !== undefined ? cpusText(facts.cpus) : ''
  const memory = facts.memory_bytes !== undefined ? formatBytes(facts.memory_bytes) : ''
  const docker = facts.docker ? `Docker ${facts.docker}` : ''
  return [facts.os, facts.arch, cpus, memory, docker].filter(Boolean).join(' · ')
}

export interface MachineMeter {
  label: string
  /** 0 to 100. */
  percent: number
  detail: string
}

/** The colour of a meter: past 85% used is worth a look. */
export function meterColor(percent: number): string {
  return percent >= 85 ? 'warning' : 'success'
}

/** How busy it is, while online: CPU, memory and disk, each as the share the server works out and in words. */
export function machineMeters(machine: Machine): MachineMeter[] {
  if (machine.state !== 'online') return []
  const facts = factsOf(machine)
  const usage = usageOf(machine)
  const { cpu, memory, disk } = machine.shares
  const meters: MachineMeter[] = []
  if (cpu !== null && usage.load !== undefined && facts.cpus) {
    meters.push({
      label: 'CPU',
      percent: Math.round(cpu),
      detail: `Load ${usage.load.toFixed(2)} on ${cpusText(facts.cpus)}`,
    })
  }
  if (memory !== null && usage.memory_free_bytes !== undefined && facts.memory_bytes) {
    meters.push({
      label: 'Memory',
      percent: Math.round(memory),
      detail: `${formatBytes(facts.memory_bytes - usage.memory_free_bytes)} of ${formatBytes(facts.memory_bytes)} used`,
    })
  }
  if (disk !== null && usage.disk_free_bytes !== undefined && usage.disk_total_bytes) {
    meters.push({
      label: 'Disk',
      percent: Math.round(disk),
      detail: `${formatBytes(usage.disk_free_bytes)} free of ${formatBytes(usage.disk_total_bytes)}`,
    })
  }
  return meters
}

/** Whether previews can be served from it: connected, running our latest software, and reachable from
 *  the web on ports 80 and 443. */
export function machineReadiness(machine: Machine): {
  isReady: boolean
  label: string
  intent: Intent
  checks: ChecklistItem[]
} {
  const reach = reachOf(machine)
  const isChecked = !!reach.checked_at && !!machine.public_ip
  const checks: ChecklistItem[] = [
    {
      label: 'Server connected',
      isMet: machine.state === 'online',
      fix: 'Check the server is on and can reach the internet. On it, docker ps shows blacksmith-machine running.',
    },
    {
      label: 'Port 80 open (http)',
      isMet: !!reach.http,
      fix: 'Open port 80 in its firewall and cloud security group.',
    },
    {
      label: 'Port 443 open (https)',
      isMet: !!reach.https,
      fix: 'Open port 443 in its firewall and cloud security group.',
    },
    {
      label: 'Up to date',
      isMet: !machine.is_outdated,
      fix: 'It runs an older version of our software. Update it below.',
    },
  ]
  const isReady = checks.every((check) => check.isMet)
  const label =
    machine.state === 'waiting'
      ? 'Not linked yet'
      : isReady
        ? 'Ready for previews'
        : machine.state !== 'online'
          ? 'Offline'
          : machine.is_outdated
            ? 'Needs updating'
            : !isChecked
              ? 'Checking its ports…'
              : 'Ports closed'
  const intent: Intent = isReady ? 'success' : machine.state === 'online' && isChecked ? 'warning' : 'neutral'
  return { isReady, label, intent, checks }
}

/** Everything known about it, for its details; those worth copying, such as its address, say so. */
export function machineDetails(machine: Machine): { label: string; value: string; isCopyable?: boolean }[] {
  const facts = factsOf(machine)
  return [
    { label: 'Public address', value: machine.public_ip ?? '', isCopyable: true },
    { label: 'Hostname', value: facts.hostname ?? '' },
    { label: 'Operating system', value: facts.os ?? '' },
    { label: 'Kernel', value: facts.kernel ?? '' },
    { label: 'Architecture', value: facts.arch ?? '' },
    { label: 'CPUs', value: facts.cpus !== undefined ? String(facts.cpus) : '' },
    { label: 'Memory', value: facts.memory_bytes !== undefined ? formatBytes(facts.memory_bytes) : '' },
    { label: 'Docker', value: facts.docker ?? '' },
    {
      label: 'Containers running',
      value: usageOf(machine).containers !== undefined ? String(usageOf(machine).containers) : '',
    },
    { label: 'Installed version', value: facts.agent ?? '' },
    { label: 'Linked', value: machine.joined_at ? format(new Date(machine.joined_at), 'd MMM yyyy, HH:mm') : '' },
    { label: 'Last heard from', value: machine.last_seen_at ? ago(machine.last_seen_at) : '' },
  ].filter((item) => item.value)
}
