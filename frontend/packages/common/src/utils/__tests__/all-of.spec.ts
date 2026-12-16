import { describe, expect, it, vi } from 'vitest'
import { allOf } from '../all-of'
import type { CallbackTask } from '../callbacks'

const later =
  <T>(result: T): CallbackTask<T> =>
  ({ onSuccess }) =>
    queueMicrotask(() => onSuccess?.(result))
const failing =
  (message: string): CallbackTask<string> =>
  ({ onError }) =>
    queueMicrotask(() => onError?.(new Error(message)))

describe('allOf', () => {
  it('should give every result in the order of the steps, then settle once', async () => {
    const onSuccess = vi.fn()
    const onSettled = vi.fn()
    allOf([later('a'), later('b')], { onSuccess, onSettled })
    await Promise.resolve()

    expect(onSuccess).toHaveBeenCalledWith(['a', 'b'])
    expect(onSettled).toHaveBeenCalledTimes(1)
  })

  it('should report the first error only, and no success', async () => {
    const onSuccess = vi.fn()
    const onError = vi.fn()
    allOf([failing('first'), failing('second'), later('c')], { onSuccess, onError })
    await Promise.resolve()

    expect(onError).toHaveBeenCalledTimes(1)
    expect(onError.mock.calls[0]![0].message).toBe('first')
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it('should succeed at once with no steps', () => {
    const onSuccess = vi.fn()
    allOf([], { onSuccess })

    expect(onSuccess).toHaveBeenCalledWith([])
  })
})
