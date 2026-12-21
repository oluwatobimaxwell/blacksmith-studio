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
      banner: { url: 'http://abc.apps.localhost/1.2.0/media/timeline.png', caption: 'The quarter' },
      tools: [{ name: 'create_roadmap', description: 'Makes a roadmap from the backlog.' }],
      skills: [],
      isSuspended: false,
    })
  })

  it('should say when the version it runs was built before Studio signed its calls', () => {
    const app = uploaded('acme.roadmap')
    const upToDate = appDetailOf([app], 'acme.roadmap')
    const behind = { ...app, outside: { ...app.outside!, is_behind_on_security: true } }

    expect(upToDate?.isBehindOnSecurity).toBe(false)
    expect(appDetailOf([behind], 'acme.roadmap')?.isBehindOnSecurity).toBe(true)
  })

  it('should list its facts, how it stands here and what it may reach, then its links, leaving out what it does not say', () => {
    const information = appDetailOf([uploaded('acme.roadmap')], 'acme.roadmap')?.information ?? []

    expect(information.map((row) => row.label)).toEqual([
      'Developer',
      'Category',
      'Version',
      'Added here',
      'Shows in',
      'Projects',
      'Reaches',
      'Size',
      'Studio API',
      'Help and support',
      'Terms of service',
    ])
    expect(information).toContainEqual({ label: 'Developer', value: 'Acme Tools', url: 'https://acme.dev' })
    expect(information).toContainEqual({ label: 'Version', value: '1.2.0, released Dec 12, 2026' })
    expect(information).toContainEqual({ label: 'Projects', value: 'All projects' })
    expect(information).toContainEqual({ label: 'Reaches', value: 'api.acme.dev' })
    expect(information).toContainEqual({ label: 'Terms of service', value: '', url: 'https://acme.dev/terms' })
  })

  it('should say at its foot who made it, and that Studio has not reviewed it', () => {
    expect(appDetailOf([uploaded('acme.roadmap')], 'acme.roadmap')?.notice).toBe(
      'Roadmap is made by Acme Tools, not by Studio. Its screens run on their own address, kept apart from Studio and from other apps. Studio has not reviewed it.',
    )
  })

  it('should say an app that names no outside address reaches only its own files', () => {
    const app = uploaded('acme.roadmap')
    const information = appDetailOf(
      [{ ...app, outside: { ...app.outside!, connect: [] } }],
      'acme.roadmap',
    )?.information

    expect(information).toContainEqual({ label: 'Reaches', value: 'Only its own files' })
  })

  it('should have no page for an app the workspace did not upload', () => {
    expect(appDetailOf([installed(BuiltInAppEnum.STUDIO_TICKETS)], BuiltInAppEnum.STUDIO_TICKETS)).toBeNull()
    expect(appDetailOf([uploaded('acme.roadmap')], 'acme.gone')).toBeNull()
  })
})
