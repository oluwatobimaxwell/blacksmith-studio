import { describe, expect, it, vi } from 'vitest'
import type { CallbackTask } from '../callbacks'
import { settleAll } from '../settle-all'

const later =
  <T>(result: T): CallbackTask<T> =>
  ({ onSuccess }) =>
    queueMicrotask(() => onSuccess?.(result))
const failing =
  (message: string): CallbackTask<string> =>
  ({ onError }) =>
    queueMicrotask(() => onError?.(new Error(message)))

describe('settleAll', () => {
  it('should wait for every step, keeping what worked and what did not', async () => {
    const onDone = vi.fn()
    settleAll([later('a'), failing('no'), later('b')], onDone)
    await Promise.resolve()

    expect(onDone).toHaveBeenCalledTimes(1)
    expect(onDone.mock.calls[0]![0].done).toEqual(['a', 'b'])
    expect(onDone.mock.calls[0]![0].failed.map((error: Error) => error.message)).toEqual(['no'])
  })

  it('should be done at once with no steps', () => {
    const onDone = vi.fn()
    settleAll([], onDone)

    expect(onDone).toHaveBeenCalledWith({ done: [], failed: [] })
  })
})
