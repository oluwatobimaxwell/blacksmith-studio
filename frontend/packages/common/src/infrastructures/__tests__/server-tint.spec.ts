import { describe, expect, it } from 'vitest'
import { serverTint } from '../utils/server-tint'

describe('serverTint', () => {
  it('should tint green while it runs, amber while it waits, and not at all while offline', () => {
    expect(['online', 'waiting', 'offline'].map(serverTint)).toEqual(['success', 'warning', undefined])
  })
})
