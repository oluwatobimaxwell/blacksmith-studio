import { describe, expect, it } from 'vitest'
import { isOutPerTicket } from '../utils/out-per-ticket'

describe('isOutPerTicket', () => {
  it('should hold only when every ticket has a pull request of its own', () => {
    expect(isOutPerTicket([{ pr_number: 16 }, { pr_number: 17 }])).toBe(true)
    expect(isOutPerTicket([{ pr_number: 16 }, { pr_number: null }])).toBe(false)
    expect(isOutPerTicket([])).toBe(false)
    expect(isOutPerTicket(undefined)).toBe(false)
  })
})
