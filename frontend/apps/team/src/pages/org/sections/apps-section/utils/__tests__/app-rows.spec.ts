import { describe, expect, it } from 'vitest'
import { BuiltInAppEnum, type AppInstallation } from '@blacksmith/api'
import { appRows } from '../app-rows'

const installed = (app: string): AppInstallation => ({
  id: app,
  app,
  built_in: app as BuiltInAppEnum,
  status: 'active',
  project_selection: 'all',
  projects: [],
  outside: null,
})

const uploaded = (app: string, status: AppInstallation['status'] = 'active'): AppInstallation => ({
  id: `installation-${app}`,
  app,
  built_in: null,
  status,
  project_selection: 'all',
  projects: [],
  outside: {
    name: 'Roadmap',
    version: '1.2.0',
    is_reviewed: false,
    group: { label: 'Roadmap', hint: 'Plan the quarter', section: 'Work', icon: 'not-a-studio-icon' },
    shows_in: ['chat'],
    screen_url: 'http://abc.apps.localhost/1.2.0/index.html',
  },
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

  it('should list an uploaded app by its name, with its version and how it stands', () => {
    const [other] = appRows([uploaded('acme.roadmap', 'suspended')]).others

    expect(other).toMatchObject({
      key: 'acme.roadmap',
      label: 'Roadmap',
      hint: 'Plan the quarter',
      isBuiltIn: false,
      outside: { installationId: 'installation-acme.roadmap', version: '1.2.0', isReviewed: false, isSuspended: true },
    })
    expect(other?.icon).not.toBeNull()
  })
})
