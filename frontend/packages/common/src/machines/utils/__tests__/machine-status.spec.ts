import { describe, expect, it } from 'vitest'
import { machineStatus } from '../machine-status'

const machine = (state: string) => ({ state, last_seen_at: '2026-12-01T09:00:00Z' }) as never

describe('machineStatus', () => {
  it('should say how the server stands in a word, with a dot only while it is reached or waiting', () => {
    expect(machineStatus(machine('online'))).toEqual({ label: 'Online', dot: 'success' })
    expect(machineStatus(machine('waiting'))).toEqual({ label: 'Waiting', dot: 'warning' })
    expect(machineStatus(machine('offline'))).toEqual({ label: 'Offline', dot: null })
  })
})
