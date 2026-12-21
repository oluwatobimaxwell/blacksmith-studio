import { describe, expect, it } from 'vitest'
import { SETTINGS_SECTIONS } from '../settings-sections'
import { settingsRailEntries } from '../settings-rail-entries'

describe('settingsRailEntries', () => {
  it('should give each section its address, group and danger, open on the pages under it', () => {
    const entries = settingsRailEntries(SETTINGS_SECTIONS, (section) => `/w/projects/p/settings/${section.slug}`)

    expect(entries.map((entry) => entry.label)).toEqual(SETTINGS_SECTIONS.map((section) => section.label))
    expect(entries.find((entry) => entry.slug === 'github')).toMatchObject({
      href: '/w/projects/p/settings/github',
      matchNested: true,
    })
    expect(entries.filter((entry) => entry.danger).map((entry) => entry.label)).toEqual(['Danger zone'])
  })
})
