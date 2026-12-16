import type { Infrastructure, InfrastructureChoice, Machine, MachinePoint } from '@blacksmith/api'
import { LEDGER } from '../ids'

const GB = 1024 ** 3

interface ServerSpec {
  id: string
  name: string
  infrastructure: string
  role: Machine['role']
  ip: string
  cpus: number
  memoryGb: number
  diskGb: number
  /** How busy it is now, in percent. */
  cpu: number
  memory: number
  disk: number
  containers: number
}

function server(spec: ServerSpec): Machine {
  const memoryBytes = spec.memoryGb * GB
  const diskBytes = spec.diskGb * GB
  return {
    id: spec.id,
    name: spec.name,
    state: 'online',
    facts: {
      os: 'Ubuntu 24.04',
      kernel: '6.8.0-49-generic',
      arch: 'x86_64',
      hostname: spec.name,
      docker: '27.3.1',
      agent: '1.14.0',
      cpus: spec.cpus,
      memory_bytes: memoryBytes,
    },
    usage: {
      load: (spec.cpu / 100) * spec.cpus,
      memory_free_bytes: memoryBytes * (1 - spec.memory / 100),
      disk_free_bytes: diskBytes * (1 - spec.disk / 100),
      disk_total_bytes: diskBytes,
      containers: spec.containers,
    },
    shares: { cpu: spec.cpu, memory: spec.memory, disk: spec.disk, containers: spec.containers },
    containers: [],
    public_ip: spec.ip,
    reach: { http: true, https: true, checked_at: '2026-12-02T09:20:00Z' },
    joined_at: '2026-10-14T10:00:00Z',
    last_seen_at: '2026-12-02T09:29:50Z',
    created_at: '2026-10-14T09:55:00Z',
    is_outdated: false,
    update_command: '',
    updates_itself: true,
    infrastructure: spec.infrastructure,
    role: spec.role,
    swarm_error: '',
    project: LEDGER.projectId,
    project_name: 'Ledger',
  }
}

const PRODUCTION = 'infra-production'
const SHARED = 'infra-shared'

const PRODUCTION_SERVERS = [
  server({
    id: 'm-prod-1',
    name: 'ledger-prod-1',
    infrastructure: PRODUCTION,
    role: 'manager',
    ip: '142.93.41.18',
    cpus: 4,
    memoryGb: 8,
    diskGb: 160,
    cpu: 38,
    memory: 61,
    disk: 42,
    containers: 7,
  }),
  server({
    id: 'm-prod-2',
    name: 'ledger-prod-2',
    infrastructure: PRODUCTION,
    role: 'manager',
    ip: '142.93.41.27',
    cpus: 4,
    memoryGb: 8,
    diskGb: 160,
    cpu: 31,
    memory: 54,
    disk: 39,
    containers: 6,
  }),
  server({
    id: 'm-prod-3',
    name: 'ledger-prod-3',
    infrastructure: PRODUCTION,
    role: 'worker',
    ip: '159.65.22.104',
    cpus: 8,
    memoryGb: 16,
    diskGb: 320,
    cpu: 57,
    memory: 72,
    disk: 48,
    containers: 9,
  }),
]
const SHARED_SERVERS = [
  server({
    id: 'm-shared-1',
    name: 'ledger-shared-1',
    infrastructure: SHARED,
    role: 'manager',
    ip: '64.226.70.12',
    cpus: 4,
    memoryGb: 8,
    diskGb: 160,
    cpu: 22,
    memory: 49,
    disk: 35,
    containers: 14,
  }),
]

const target = (id: string, kind: string) => ({ id, project: LEDGER.projectId, project_name: 'Ledger', kind })

/** Ledger's servers: three in a swarm for production, and one that staging and the ticket environments share. */
export const LEDGER_INFRASTRUCTURES: Infrastructure[] = [
  {
    id: PRODUCTION,
    name: 'Production',
    project: LEDGER.projectId,
    project_name: 'Ledger',
    mode: 'swarm',
    main: 'm-prod-1',
    handing_to: null,
    handover_error: '',
    targets: [target('env-production', 'production')],
    nodes: PRODUCTION_SERVERS,
    created_at: '2026-10-14T09:50:00Z',
  },
  {
    id: SHARED,
    name: 'Shared',
    project: LEDGER.projectId,
    project_name: 'Ledger',
    mode: 'compose',
    main: 'm-shared-1',
    handing_to: null,
    handover_error: '',
    targets: [target('env-staging', 'staging'), target('env-ldg-106', 'feature'), target('env-ldg-105', 'feature')],
    nodes: SHARED_SERVERS,
    created_at: '2026-10-14T09:52:00Z',
  },
]

/** The same, as the project's setup names them. */
export const LEDGER_INFRASTRUCTURE_CHOICES: InfrastructureChoice[] = LEDGER_INFRASTRUCTURES.map(
  ({ id, name, project, mode, main, nodes }) => ({
    id,
    name,
    project,
    mode,
    main,
    nodes: nodes.map(({ id: node, name: nodeName, state, public_ip, reach, role }) => ({
      id: node,
      name: nodeName,
      state,
      public_ip,
      reach,
      role,
    })),
  }),
)

export const PRODUCTION_INFRASTRUCTURE = PRODUCTION
export const SHARED_INFRASTRUCTURE = SHARED

const SPAN_MINUTES: Record<string, number> = { '1h': 60, '6h': 360, '24h': 1440, '7d': 10080 }
const NOW = Date.parse('2026-12-02T09:30:00Z')

/** One server's readings over a span: sixty points that wander around how busy it is now. */
export function serverReadings(machineId: string, span: string): MachinePoint[] {
  const machine = [...PRODUCTION_SERVERS, ...SHARED_SERVERS].find((each) => each.id === machineId)
  if (!machine) return []
  const { cpu, memory, disk, containers } = machine.shares
  const step = ((SPAN_MINUTES[span] ?? 60) * 60_000) / 60
  const seed = machineId.length
  return Array.from({ length: 60 }, (_, index) => {
    const wave = Math.sin((index + seed) / 6) * 9 + Math.sin((index * seed) / 3.7) * 4
    return {
      cpu: Math.max(4, (cpu ?? 0) + wave),
      memory: Math.max(10, (memory ?? 0) + wave / 4),
      disk: (disk ?? 0) - (59 - index) * 0.02,
      containers,
      at: new Date(NOW - (59 - index) * step).toISOString(),
    }
  })
}
