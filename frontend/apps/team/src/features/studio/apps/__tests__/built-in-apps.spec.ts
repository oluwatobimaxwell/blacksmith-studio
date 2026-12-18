import { describe, expect, it } from 'vitest'
import { ARTIFACT_TYPE_APPS } from '@blacksmith/common/docs-screen'
import { BUILT_IN_APPS } from '../manifests'
import { appTabsOf } from '../utils/app-tabs'
import { BUILT_IN_SCREENS } from '../utils/built-in-screens'

const ids = BUILT_IN_APPS.map((app) => app.id)
const tabs = BUILT_IN_APPS.flatMap(appTabsOf)

describe('built-in apps', () => {
  it('should give every app its own id', () => {
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('should only depend on apps Studio has', () => {
    const needs = BUILT_IN_APPS.flatMap((app) => app.needs ?? [])
    expect(needs.filter((id) => !ids.includes(id))).toEqual([])
  })

  it('should never suggest the same shortcut for two apps', () => {
    const shortcuts = BUILT_IN_APPS.flatMap((app) => (app.shortcut ? [app.shortcut] : []))
    expect(new Set(shortcuts).size).toBe(shortcuts.length)
  })

  it('should open each page from one tab only, with a body for each', () => {
    const pages = tabs.map((tab) => tab.value)
    expect(new Set(pages).size).toBe(pages.length)
    expect(pages.sort()).toEqual(Object.keys(BUILT_IN_SCREENS).sort())
  })

  it('should show hidden tabs wherever their app shows, without offering them', () => {
    for (const app of BUILT_IN_APPS) {
      const [own, ...hidden] = appTabsOf(app)
      for (const tab of hidden) expect(tab).toMatchObject({ isUnlisted: true, shows: own!.shows })
    }
    expect(tabs.filter((tab) => tab.isUnlisted).map((tab) => tab.value)).toEqual(['reviewer'])
  })

  it('should let each artifact type join only a group that takes artifact types', () => {
    for (const type of ARTIFACT_TYPE_APPS) {
      const group = BUILT_IN_APPS.find((app) => app.id === type.group)
      expect(group?.group.takes).toContain('artifact-type')
    }
  })
})
