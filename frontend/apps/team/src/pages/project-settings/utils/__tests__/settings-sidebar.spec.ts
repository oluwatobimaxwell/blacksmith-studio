import { describe, expect, it } from 'vitest'
import { innerSidebarGroups } from '@/shared/components/studio-frame'
import { SETTINGS_SECTIONS } from '../settings-sections'
import { settingsSidebarLinks } from '../settings-sidebar'

describe('settingsSidebarLinks', () => {
  it('should group the sections, set the danger zone apart at the foot, and mark the one open', () => {
    const links = settingsSidebarLinks(SETTINGS_SECTIONS, (section) => `/w/projects/p/settings/${section.slug}`)
    const groups = innerSidebarGroups(links, '/w/projects/p/settings/github')

    expect(groups.map((group) => group.title)).toEqual(['Project', 'Workspace', 'Code', undefined])
    expect(groups.at(-1)?.rows.map((row) => row.label)).toEqual(['Danger zone'])
    expect(
      groups
        .flatMap((group) => group.rows)
        .filter((row) => row.isActive)
        .map((row) => row.label),
    ).toEqual(['GitHub'])
  })
})
