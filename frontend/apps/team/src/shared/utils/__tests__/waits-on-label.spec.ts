import { describe, expect, it } from 'vitest'
import { waitsOnLabel } from '../waits-on-label'

describe('waitsOnLabel', () => {
  it('should name the one task a task waits on, and count several', () => {
    expect(waitsOnLabel([])).toBe('Waits on nothing')
    expect(waitsOnLabel(['1. Checkout page'])).toBe('Waits on 1. Checkout page')
    expect(waitsOnLabel(['1. Checkout page', '3. Refunds'])).toBe('Waits on 2 tasks')
  })
})
