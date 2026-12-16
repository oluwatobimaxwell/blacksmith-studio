import type { DiagramNode } from '@/data/diagrams/diagram-node'

/** A way out of the agent's machine: the gate that adds the key, and the service it reaches. */
export interface KeyGate {
  gate: DiagramNode
  service: DiagramNode
}

/** The agent's machine, which holds no key. */
export const KEY_MACHINE = {
  title: 'Agent’s machine',
  lines: ['A container of its own', 'No keys inside', 'Put away when idle'],
}

/** Every way out, each through a gate that adds the key. */
export const KEY_GATES: KeyGate[] = [
  {
    gate: { title: 'Git gate', detail: 'Checks the grant, adds the token' },
    service: { title: 'GitHub', detail: 'Protected branches refused' },
  },
  {
    gate: { title: 'Model gate', detail: 'Adds the key, counts what it used' },
    service: { title: 'The AI model', detail: 'Its key stays on the server' },
  },
  {
    gate: { title: 'The studio', detail: 'Adds your own token' },
    service: { title: 'Connectors', detail: 'Linear, Sentry, Notion' },
  },
  {
    gate: { title: 'Egress proxy', detail: 'Only hosts on its list' },
    service: { title: 'Package registries', detail: 'Every request logged' },
  },
]
