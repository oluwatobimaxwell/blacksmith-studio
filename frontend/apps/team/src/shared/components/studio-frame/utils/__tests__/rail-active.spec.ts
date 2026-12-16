import { describe, expect, it } from 'vitest'
import { isRailActive } from '../rail-active'

describe('isRailActive', () => {
  it('should open a page at its own address and under it', () => {
    expect(isRailActive('/w/projects/p/sprints', '/w/projects/p/sprints')).toBe(true)
    expect(isRailActive('/w/projects/p/sprints/s1/tasks/t1', '/w/projects/p/sprints')).toBe(true)
  })

  it('should not open a page whose address only starts the same way', () => {
    expect(isRailActive('/w/projects/p/sprints-archive', '/w/projects/p/sprints')).toBe(false)
  })

  it('should open an exact page only at its own address', () => {
    expect(isRailActive('/w/projects/p', '/w/projects/p', true)).toBe(true)
    expect(isRailActive('/w/projects/p/sprints', '/w/projects/p', true)).toBe(false)
  })
})
