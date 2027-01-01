import type { SandboxMachine } from '@blacksmith/api'
import { machineNotice } from '../utils/machine-notice'

const machine = (state: SandboxMachine['state'], message = '') => ({ state, message }) as SandboxMachine

describe('machineNotice', () => {
  it('should say nothing while all is well', () => {
    expect(machineNotice(false, null, 'Ada')).toBeNull()
    expect(machineNotice(false, machine('ready'), 'Ada')).toBeNull()
    expect(machineNotice(false, machine('finished'), 'Ada')).toBeNull()
  })

  it("should put Studio's connection first", () => {
    expect(machineNotice(true, machine('failed'), 'Ada')?.title).toBe("Can't reach Studio")
  })

  it('should say what became of the sandbox, and what the next message does', () => {
    expect(machineNotice(false, machine('archived'), 'Ada')?.title).toBe("Ada's computer is paused")
    expect(machineNotice(false, machine('failed', 'The image could not be pulled.'), 'Ada')?.text).toBe(
      'The image could not be pulled. Your next message tries again.',
    )
    expect(machineNotice(false, machine('lost'), 'Ada')?.title).toBe("Ada's computer stopped")
  })
})
