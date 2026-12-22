import { describe, expect, it } from 'vitest'
import { serviceEndLine } from '../service-end-line'

describe('serviceEndLine', () => {
  it('should say only how long it has run while it runs well', () => {
    expect(serviceEndLine({ label: 'Running', detail: 'Up 21 days' }, 'success')).toBe('Up 21 days')
  })

  it('should name what is wrong before the detail', () => {
    expect(serviceEndLine({ label: 'Restarting', detail: 'Up 2 min' }, 'warning')).toBe('Restarting · Up 2 min')
  })
})
