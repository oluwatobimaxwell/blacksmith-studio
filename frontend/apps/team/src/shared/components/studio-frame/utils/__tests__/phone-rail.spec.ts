import { describe, expect, it } from 'vitest'
import { phoneRail } from '../phone-rail'
import type { RailEntry } from '../rail-entry'

const pages = (n: number): RailEntry[] =>
  Array.from({ length: n }, (_, i) => ({
    key: `p${i}`,
    label: `Page ${i}`,
    icon: null,
    href: `/p${i}`,
    isActive: false,
  }))

describe('phoneRail', () => {
  it('should show every page as a tab when five or fewer fit and nothing else needs room', () => {
    expect(phoneRail(pages(5), false)).toMatchObject({ tabs: pages(5), more: [], needsMore: false })
  })

  it('should show four pages and put the rest under More when there are more than five', () => {
    const { tabs, more, needsMore } = phoneRail(pages(7), false)
    expect(tabs.map((page) => page.key)).toEqual(['p0', 'p1', 'p2', 'p3'])
    expect(more.map((page) => page.key)).toEqual(['p4', 'p5', 'p6'])
    expect(needsMore).toBe(true)
  })

  it('should keep a More for what only the rail holds, such as the account, however few the pages', () => {
    expect(phoneRail(pages(3), true)).toMatchObject({ tabs: pages(3), more: [], needsMore: true })
  })

  it('should read More open, with something waiting, while one of its pages is open or has a count', () => {
    const entries = pages(6).map((page, i) => (i === 5 ? { ...page, isActive: true, badge: { count: 2 } } : page))
    expect(phoneRail(entries, false)).toMatchObject({ isMoreActive: true, hasWaiting: true })
  })
})
