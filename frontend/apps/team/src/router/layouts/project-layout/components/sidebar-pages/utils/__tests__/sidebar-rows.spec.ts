import { describe, expect, it } from 'vitest'
import { splitSidebarRows, type SidebarRow } from '../sidebar-rows'

const row = (key: string, extra: Partial<SidebarRow> = {}): SidebarRow => ({
  key,
  href: `/${key}`,
  icon: null,
  label: key,
  ariaLabel: key,
  isActive: false,
  ...extra,
})

describe('splitSidebarRows', () => {
  it('should show the first few and put the rest under More, with how many wait across them', () => {
    const rows = [
      row('home'),
      row('work', { count: 3 }),
      row('docs'),
      row('infra'),
      row('security', { count: 18 }),
      row('apps'),
    ]

    const split = splitSidebarRows(rows)

    expect(split.shown.map((each) => each.key)).toEqual(['home', 'work', 'docs'])
    expect(split.more.map((each) => each.key)).toEqual(['infra', 'security', 'apps'])
    expect(split.moreCount).toBe(18)
    expect(split.isMoreActive).toBe(false)
  })

  it('should mark More current while one of its pages is open', () => {
    const split = splitSidebarRows([row('home'), row('work'), row('docs'), row('security', { isActive: true })])

    expect(split.isMoreActive).toBe(true)
    expect(split.moreCount).toBe(0)
  })
})
