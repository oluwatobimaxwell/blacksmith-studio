import { describe, expect, it } from 'vitest'
import { fixCounts } from '../fix-counts'
import { finding } from '../../__tests__/fixtures'

const byStatus = { open: 3, fixed: 4, muted: 1 }

describe('fixCounts', () => {
  it('should count To fix by its fixes, one upgrade fixing two findings', () => {
    const open = [
      finding({ fixedIn: ['1.1.17'] }),
      finding({ fixedIn: ['1.1.20'], severity: 'critical' }),
      finding({ kind: 'secret', severity: 'high', rule: 'generic-api-key', path: 'settings.py', line: 4 }),
    ]
    expect(fixCounts(byStatus, open)).toEqual({ open: 2, fixed: 4, muted: 1 })
  })

  it("should keep the scan's counts until the open findings are read", () => {
    expect(fixCounts(byStatus, [])).toBe(byStatus)
  })
})
