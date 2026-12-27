import { describe, expect, it } from 'vitest'
import { BuiltInAppEnum } from '@blacksmith/api'
import { uploadedAppRows } from '../app-rows'
import { installed, uploaded } from './fixtures'

describe('uploadedAppRows', () => {
  it('should leave out what Studio comes with', () => {
    expect(
      uploadedAppRows([installed(BuiltInAppEnum.STUDIO_TICKETS), uploaded('acme.roadmap')]).map((row) => row.key),
    ).toEqual(['acme.roadmap'])
  })

  it('should list an uploaded app by its name, with its logo, its version and how it stands', () => {
    const [row] = uploadedAppRows([uploaded('acme.roadmap', 'suspended')])

    expect(row).toMatchObject({
      key: 'acme.roadmap',
      label: 'Roadmap',
      hint: 'Plan the quarter',
      category: 'Planning',
      logoUrl: 'http://abc.apps.localhost/1.2.0/media/logo.png',
      outside: {
        installationId: 'installation-acme.roadmap',
        version: '1.2.0',
        isReviewed: false,
        isSuspended: true,
        isInDevelopment: false,
      },
    })
    expect(row?.icon).not.toBeNull()
  })

  it("should mark an app run from its developer's machine as in development", () => {
    const app = uploaded('acme.roadmap')
    const dev = {
      ...app,
      outside: {
        ...app.outside!,
        development: { developer: 'Ada', is_running: false, in_chat: false, chat: null, source_app: null },
      },
    }

    expect(uploadedAppRows([dev])[0]?.outside.isInDevelopment).toBe(true)
  })
})
