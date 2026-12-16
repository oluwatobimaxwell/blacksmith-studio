import { describe, expect, it } from 'vitest'
import type { MachineReading, SandboxMachine, SandboxMachines } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { SandboxEvent, SandboxReadingEvent } from '../types'
import { liveMachines } from '../utils/live-machines'

const reading = (at: string, cpu = 10): MachineReading => ({
  at,
  cpu_percent: cpu,
  cpus: 2,
  memory_bytes: 1,
  memory_limit_bytes: 2,
  network_in_bytes: 0,
  network_out_bytes: 0,
  processes: 1,
})
const machine = (id: string, over: Partial<SandboxMachine> = {}): SandboxMachine => ({
  id,
  name: `bsx-${id}`,
  state: 'ready',
  busy_with: 'implement',
  message: '',
  os_name: 'Debian GNU/Linux 12 (bookworm)',
  kernel: '6.10.14-linuxkit',
  arch: 'aarch64',
  created_at: '2026-09-25T10:00:00Z',
  ready_at: '2026-09-25T10:00:30Z',
  ended_at: null,
  reading: null,
  ...over,
})
const list = (at: string, machines: SandboxMachine[], taskId = 't1'): SandboxMachines => ({
  task_id: taskId,
  session_id: null,
  at,
  machines,
})
const sentList = (value: SandboxMachines) =>
  ({ data: { action: 'machines', ...value } }) as ChannelMessage<SandboxEvent>
const sentReading = (sandboxId: string, value: MachineReading, taskId = 't1') =>
  ({
    data: { action: 'reading', task_id: taskId, sandbox_id: sandboxId, reading: value },
  }) as ChannelMessage<SandboxReadingEvent>

describe('liveMachines', () => {
  it('should show the list the socket sent last for this ticket', () => {
    const fetched = list('2026-09-25T10:00:00Z', [machine('a', { state: 'pending' })])
    const sent = list('2026-09-25T10:01:00Z', [machine('a')])

    expect(liveMachines(fetched, [sentList(sent)], [], { task_id: 't1' })[0]?.state).toBe('ready')
  })

  it('should keep the page list when it is newer or the socket sent another tickets', () => {
    const fetched = list('2026-09-25T10:05:00Z', [machine('a')])

    expect(liveMachines(fetched, [sentList(list('2026-09-25T10:01:00Z', []))], [], { task_id: 't1' })).toHaveLength(1)
    expect(
      liveMachines(fetched, [sentList(list('2026-09-25T11:00:00Z', [], 't2'))], [], { task_id: 't1' }),
    ).toHaveLength(1)
  })

  it('should give each machine its newest reading', () => {
    const fetched = list('2026-09-25T10:00:00Z', [
      machine('a', { reading: reading('2026-09-25T10:00:00Z') }),
      machine('b'),
    ])
    const readings = [
      sentReading('a', reading('2026-09-25T10:00:03Z', 20)),
      sentReading('a', reading('2026-09-25T10:00:06Z', 30)),
      sentReading('b', reading('2026-09-25T10:00:06Z', 50), 't2'),
    ]

    const [a, b] = liveMachines(fetched, [], readings, { task_id: 't1' })

    expect(a?.reading?.cpu_percent).toBe(30)
    expect(b?.reading).toBeNull()
  })

  it('should keep the page reading when it is newer than any sent', () => {
    const fetched = list('2026-09-25T10:00:00Z', [machine('a', { reading: reading('2026-09-25T10:00:09Z', 40) })])

    const [a] = liveMachines(fetched, [], [sentReading('a', reading('2026-09-25T10:00:03Z', 20))], { task_id: 't1' })

    expect(a?.reading?.cpu_percent).toBe(40)
  })

  it("should show a project session's sandboxes, apart from any ticket's", () => {
    const session = { ...list('2026-09-25T10:01:00Z', [machine('s')]), task_id: null, session_id: 's1' }

    expect(liveMachines(null, [sentList(session)], [], { session_id: 's1' })).toHaveLength(1)
    expect(liveMachines(null, [sentList(session)], [], { task_id: 't1' })).toEqual([])
  })

  it('should have nothing before anything arrives', () => {
    expect(liveMachines(null, [], [], { task_id: 't1' })).toEqual([])
  })
})
