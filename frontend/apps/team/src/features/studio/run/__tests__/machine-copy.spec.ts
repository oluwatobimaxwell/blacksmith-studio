import { describe, expect, it } from 'vitest'
import type { SandboxMachine } from '@blacksmith/api'
import { machineCopy, machinesInOrder, machineTime } from '../utils/machine-copy'

const machine = (over: Partial<SandboxMachine> = {}): SandboxMachine => ({
  id: 'a',
  name: 'bsx-a',
  state: 'ready',
  busy_with: null,
  message: '',
  os_name: 'Debian GNU/Linux 12 (bookworm)',
  kernel: '6.10.14-linuxkit',
  arch: 'aarch64',
  created_at: '2026-09-25T10:00:00Z',
  ready_at: '2026-09-25T10:00:00Z',
  ended_at: null,
  reading: null,
  ...over,
})

describe('machineCopy', () => {
  it('should say what work holds a machine', () => {
    expect(machineCopy(machine({ busy_with: 'qa' }))).toMatchObject({
      badge: 'Working',
      line: 'Writing test cases',
      isWorking: true,
    })
  })

  it('should call a machine between runs idle', () => {
    expect(machineCopy(machine())).toMatchObject({ badge: 'Idle', isWorking: false })
  })

  it('should call a suspended or archived machine paused', () => {
    expect(machineCopy(machine({ state: 'suspended' }))).toMatchObject({ badge: 'Paused', isWorking: false })
    expect(machineCopy(machine({ state: 'archived' })).badge).toBe('Paused')
  })

  it('should say when one failed or was lost', () => {
    expect(machineCopy(machine({ state: 'failed' })).intent).toBe('danger')
    expect(machineCopy(machine({ state: 'lost' })).badge).toBe('Lost')
  })
})

describe('machineTime', () => {
  const now = new Date('2026-09-25T10:12:00Z')

  it('should say how long a live one has been up', () => {
    expect(machineTime(machine(), now)).toBe('Up 12 minutes')
  })

  it('should say when one ended', () => {
    expect(machineTime(machine({ ended_at: '2026-09-25T10:10:00Z' }), now)).toBe('Ended 2 minutes ago')
  })

  it('should say nothing of time while one is paused', () => {
    expect(machineTime(machine({ state: 'suspended' }), now)).toBeNull()
  })

  it('should say nothing before one came up', () => {
    expect(machineTime(machine({ state: 'pending', ready_at: null }), now)).toBeNull()
  })
})

describe('machinesInOrder', () => {
  it('should put a paused machine before ended ones', () => {
    const ended = machine({ id: 'old', state: 'finished' })
    const paused = machine({ id: 'paused', state: 'archived' })

    expect(machinesInOrder([ended, paused]).map(({ id }) => id)).toEqual(['paused', 'old'])
  })

  it('should put live machines before ended ones', () => {
    const ended = machine({ id: 'old', state: 'finished' })
    const live = machine({ id: 'new' })

    expect(machinesInOrder([ended, live]).map(({ id }) => id)).toEqual(['new', 'old'])
  })
})
