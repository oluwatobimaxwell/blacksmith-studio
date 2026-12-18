import { describe, expect, it } from 'vitest'
import { LayoutDashboard, Users, Wallet } from 'lucide-react'
import { workspaceMenuRows } from '../workspace-menu-rows'

const page = (key: string) => ({ key, label: key, icon: LayoutDashboard, href: `/ws/${key}` })
const tab = (slug: string) => ({ slug, label: slug, icon: Users, href: `/ws/settings/${slug}` })

describe('workspaceMenuRows', () => {
  it('should give the home and the members a row each, and fold billing and the other settings', () => {
    const rows = workspaceMenuRows(
      [page('overview'), page('projects')],
      [],
      [tab('general'), tab('members'), tab('managers')],
      [{ ...tab('billing'), icon: Wallet }],
    )

    expect(rows.pages.map((row) => row.key)).toEqual(['overview', 'members'])
    expect(rows.folds.map((fold) => [fold.key, fold.tabs.map((t) => t.href)])).toEqual([
      ['billing', ['/ws/settings/billing']],
      ['settings', ['/ws/settings/general', '/ws/settings/managers']],
    ])
  })

  it('should give the pages only the menu opens a row after the members', () => {
    const rows = workspaceMenuRows([page('overview'), page('projects')], [page('apps')], [tab('members')], [])

    expect(rows.pages.map((row) => row.key)).toEqual(['overview', 'members', 'apps'])
  })

  it('should leave the members out for someone who may not open them', () => {
    expect(workspaceMenuRows([page('overview')], [], [tab('permissions')], []).pages.map((row) => row.key)).toEqual([
      'overview',
    ])
  })
})
