import type { Infrastructure, Machine, MachineDisk } from '@blacksmith/api'

/** An infrastructure as it stands, after a change of its servers' roles or its main; or one of its servers as it last
 *  reported, arrived or dropped. */
export type InfrastructureEvent =
  { action: 'changed'; infrastructure: Infrastructure } | { action: 'node'; machine: Machine }

/** A server's disk as it now stands, by the server's id: surveyed, being freed, or an ask failed. */
export interface MachineDiskEvent {
  action: 'changed'
  machine: string
  disk: MachineDisk
}

/** A server's reading for the minute was kept: a new point on its charts. */
export interface MachineSampleEvent {
  action: 'sampled'
  machine: string
}
