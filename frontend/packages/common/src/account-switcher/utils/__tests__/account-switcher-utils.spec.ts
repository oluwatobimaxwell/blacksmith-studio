import { describe, expect, it } from 'vitest'
import { CreditCard, LayoutDashboard } from 'lucide-react'
import { toAccountLinks, workspaceMenuGroups, workspaceSubtitle } from '..'

describe('workspaceSubtitle', () => {
  it('should say personal for a personal workspace whatever the role', () => {
    expect(workspaceSubtitle('personal', 'owner')).toBe('Personal')
  })

  it('should name the role where there is one, else the kind', () => {
    expect(workspaceSubtitle('school', 'instructor')).toBe('Instructor')
    expect(workspaceSubtitle('hiring', null)).toBe('Hiring')
    expect(workspaceSubtitle(undefined, null)).toBe('Member')
  })
})

describe('toAccountLinks', () => {
  it('should keep clickable rows and drop dividers', () => {
    const onClick = () => {}
    const links = toAccountLinks([{ label: 'Settings', onClick }, { divider: true }, { label: 'Help' }])

    expect(links).toEqual([{ key: 'Settings', label: 'Settings', icon: null, onClick }])
  })
})

describe('workspaceMenuGroups', () => {
  const home = { key: 'overview', label: 'Overview', icon: LayoutDashboard, href: '/ws', exact: true }
  const billing = {
    key: 'billing',
    label: 'Billing',
    icon: CreditCard,
    tabs: [
      { label: 'Credits', icon: CreditCard, href: '/ws/settings/billing' },
      { label: 'Budgets', icon: CreditCard, href: '/ws/settings/budgets' },
    ],
  }
  const links = (pathname: string, folds = [billing]) =>
    workspaceMenuGroups({ pages: [home], folds, pathname, navigate: () => {} })[0]!.links

  it('should list the pages first, then one row for each fold', () => {
    expect(links('/ws/projects').map((link) => link.key)).toEqual(['overview', 'billing'])
  })

  it('should light a fold on any of its pages, and the home only on itself', () => {
    expect(links('/ws/settings/budgets').map((link) => link.isCurrent)).toEqual([false, true])
    expect(links('/ws').map((link) => link.isCurrent)).toEqual([true, false])
  })

  it('should leave out a fold with nothing this person may open', () => {
    expect(links('/ws', [{ ...billing, tabs: [] }]).map((link) => link.key)).toEqual(['overview'])
  })
})
