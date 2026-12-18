import { describe, expect, it } from 'vitest'
import { BuiltInAppEnum } from '@blacksmith/api'
import { appDetailOf } from '../app-detail'
import { installed, uploaded } from './fixtures'

describe('appDetailOf', () => {
  it('should show an uploaded app as its manifest describes it, with Studio’s record of it here', () => {
    const detail = appDetailOf([uploaded('acme.roadmap')], 'acme.roadmap')

    expect(detail).toMatchObject({
      name: 'Roadmap',
      author: { name: 'Acme Tools', url: 'https://acme.dev' },
      logoUrl: 'http://abc.apps.localhost/1.2.0/media/logo.png',
      about: 'Plan the quarter beside the code.',
      reaches: ['api.acme.dev'],
      links: [{ label: 'Help and support', url: 'https://acme.dev/help' }],
      workspace: { isSuspended: false, showsIn: 'Chats', projects: 'All projects' },
    })
    expect(detail?.facts).toContainEqual({ label: 'Released', value: 'Dec 12, 2026' })
    expect(detail?.facts).toContainEqual({ label: 'Size', value: '1.4 MB' })
    expect(detail?.facts.map((fact) => fact.label)).not.toContain('License')
    expect(detail?.versions.map((line) => [line.version, line.isRunning])).toEqual([
      ['1.2.0', true],
      ['1.1.0', false],
    ])
  })

  it('should have no page for an app the workspace did not upload', () => {
    expect(appDetailOf([installed(BuiltInAppEnum.STUDIO_TICKETS)], BuiltInAppEnum.STUDIO_TICKETS)).toBeNull()
    expect(appDetailOf([uploaded('acme.roadmap')], 'acme.gone')).toBeNull()
  })
})
