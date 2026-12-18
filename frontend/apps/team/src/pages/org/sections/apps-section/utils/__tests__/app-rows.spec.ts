import { describe, expect, it } from 'vitest'
import { BuiltInAppEnum, type AppInstallation } from '@blacksmith/api'
import { appRows } from '../app-rows'

const installed = (app: string, isBuiltIn = true): AppInstallation => ({
  id: app,
  app,
  built_in: isBuiltIn ? (app as BuiltInAppEnum) : null,
  status: 'active',
  project_selection: 'all',
  projects: [],
})

describe('appRows', () => {
  it('should list only the apps the workspace has, each kind in its own order', () => {
    const rows = appRows([
      installed(BuiltInAppEnum.STUDIO_PREVIEWS),
      installed(BuiltInAppEnum.STUDIO_TICKETS),
      installed(BuiltInAppEnum.STUDIO_PAGE),
    ])

    expect(rows.tabs.map((row) => row.label)).toEqual(['Tickets', 'Previews'])
    expect(rows.artifactTypes.map((row) => row.label)).toEqual(['Page'])
    expect(rows.others).toEqual([])
  })

  it('should say an artifact type that cannot be made yet is not available', () => {
    const [sheet] = appRows([installed(BuiltInAppEnum.STUDIO_SHEET)]).artifactTypes

    expect(sheet?.hint).toBe('Not available yet')
  })

  it('should list an app Studio does not know by its key', () => {
    const [other] = appRows([installed('acme.roadmap', false)]).others

    expect(other).toMatchObject({ key: 'acme.roadmap', label: 'acme.roadmap', isBuiltIn: false })
  })
})
