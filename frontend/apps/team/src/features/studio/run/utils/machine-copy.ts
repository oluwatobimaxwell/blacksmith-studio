import { format, formatDistanceStrict } from 'date-fns'
import { formatBytes } from '@blacksmith/ui-kit'
import type { SandboxMachine } from '@blacksmith/api'

type Intent = 'primary' | 'success' | 'warning' | 'danger' | 'neutral'

export interface MachineCopy {
  badge: string
  intent: Intent
  /** What it is doing, or what became of it. */
  line: string
  /** A reading is worth showing: something is working in it. */
  isWorking: boolean
}

/** Put away with its work, on its server or in storage. */
const PAUSED_STATES: SandboxMachine['state'][] = ['suspended', 'archiving', 'archived']

/** Still holding something: running, starting, or paused. */
const KEPT_STATES: SandboxMachine['state'][] = ['pending', 'ready', ...PAUSED_STATES]

const WORK: Record<NonNullable<SandboxMachine['busy_with']>, string> = {
  implement: 'Writing the code',
  review: 'Reviewing the code',
  publish: 'Posting the review',
  pull_request: 'Describing the pull request',
  qa: 'Writing test cases',
}

/** The colour each machine state's dot is drawn in. */
export const MACHINE_INTENT_COLOR: Record<Intent, string> = {
  primary: 'accent',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  neutral: 'ink.faint',
}

/** How one sandbox reads on the ticket: a badge and a plain line. */
export function machineCopy(machine: SandboxMachine): MachineCopy {
  switch (machine.state) {
    case 'pending':
      return { badge: 'Starting', intent: 'primary', line: 'Starting up and copying the code', isWorking: false }
    case 'ready':
      return machine.busy_with
        ? { badge: 'Working', intent: 'success', line: WORK[machine.busy_with], isWorking: true }
        : { badge: 'Idle', intent: 'neutral', line: 'Waiting for the next run', isWorking: false }
    case 'suspended':
    case 'archiving':
    case 'archived':
      return {
        badge: 'Paused',
        intent: 'neutral',
        line: 'Put away with its work; the next run picks it up',
        isWorking: false,
      }
    case 'failed':
      return { badge: 'Failed', intent: 'danger', line: "Couldn't start", isWorking: false }
    case 'lost':
      return { badge: 'Lost', intent: 'warning', line: 'Stopped before it was done', isWorking: false }
    default:
      return { badge: 'Shut down', intent: 'neutral', line: 'Shut down', isWorking: false }
  }
}

/** Live ones first, then the rest, each newest first as they came. */
export function machinesInOrder(machines: SandboxMachine[]): SandboxMachine[] {
  const isLive = (machine: SandboxMachine) => KEPT_STATES.includes(machine.state)
  return [...machines.filter(isLive), ...machines.filter((machine) => !isLive(machine))]
}

/** How long it has been up, or when it ended; null before it came up, and while paused. */
export function machineTime(machine: SandboxMachine, now: Date = new Date()): string | null {
  if (PAUSED_STATES.includes(machine.state)) return null
  if (machine.ended_at) return `Ended ${formatDistanceStrict(new Date(machine.ended_at), now, { addSuffix: true })}`
  if (machine.ready_at) return `Up ${formatDistanceStrict(new Date(machine.ready_at), now)}`
  return null
}

/** Its container's name, short enough to tell two apart. */
export function machineName(machine: SandboxMachine): string {
  return machine.name.slice(0, 12)
}

/** A size, with nothing written as "0 B" rather than left blank. */
export function machineBytes(bytes: number): string {
  return formatBytes(bytes) || '0 B'
}

/** Its CPU and memory in a few words, while something works in it. */
export function machineUsage(machine: SandboxMachine): string | null {
  const reading = machineCopy(machine).isWorking ? machine.reading : null
  return reading ? `CPU ${Math.round(reading.cpu_percent)}% · ${machineBytes(reading.memory_bytes)}` : null
}

/** "25 Sep, 10:07 AM": a machine may be from another day. */
export function machineWhen(iso: string): string {
  return format(new Date(iso), 'd MMM, h:mm a')
}
