import { describe, expect, it } from 'vitest'
import { appDetailsOf, manifestOf, manifestWithDetails } from '../app-details'
import { appDetailsSchema } from '../app-details-schema'

const MANIFEST = {
  id: 'acme.desk',
  version: '0.1.0',
  name: 'Desk',
  description: 'Old words.',
  group: { label: 'Desk', hint: 'Opens in its own tab', section: 'Work', icon: 'code' },
  adds: { tab: { route: '/' } },
  links: { privacy: 'https://acme.dev/privacy' },
}

describe('app details', () => {
  it('should read the details a manifest gives, empty for those it leaves out', () => {
    expect(appDetailsOf(MANIFEST)).toEqual({
      name: 'Desk',
      description: 'Old words.',
      label: 'Desk',
      hint: 'Opens in its own tab',
      section: 'Work',
      website: '',
      support: '',
    })
  })

  it('should write the details in and keep the rest of the manifest, in its order', () => {
    const details = {
      ...appDetailsOf(MANIFEST),
      name: 'Agreement Desk',
      description: '',
      website: 'https://acme.dev',
    }
    const text = manifestWithDetails(MANIFEST, details)
    const written = JSON.parse(text)
    expect(text.endsWith('}\n')).toBe(true)
    expect(Object.keys(written)).toEqual(['id', 'version', 'name', 'group', 'adds', 'links'])
    expect(written).not.toHaveProperty('description')
    expect(written.name).toBe('Agreement Desk')
    expect(written.group).toEqual({ ...MANIFEST.group })
    expect(written.links).toEqual({ privacy: 'https://acme.dev/privacy', website: 'https://acme.dev' })
  })

  it('should leave the links out once none is given', () => {
    const bare = { ...MANIFEST, links: undefined }
    expect(JSON.parse(manifestWithDetails(bare, appDetailsOf(bare)))).not.toHaveProperty('links')
  })

  it('should point the logo at the icon saved, and leave it out once taken away', () => {
    const details = appDetailsOf(MANIFEST)
    expect(JSON.parse(manifestWithDetails(MANIFEST, details, 'ui/icon.png')).logo).toBe('ui/icon.png')
    const withLogo = { ...MANIFEST, logo: 'ui/logo.png' }
    expect(JSON.parse(manifestWithDetails(withLogo, details)).logo).toBe('ui/logo.png')
    expect(JSON.parse(manifestWithDetails(withLogo, details, ''))).not.toHaveProperty('logo')
  })

  it('should read only an object as a manifest', () => {
    expect(manifestOf('{"name": "Desk"}')).toEqual({ name: 'Desk' })
    expect(manifestOf('[1]')).toBeNull()
    expect(manifestOf('{ nope')).toBeNull()
    expect(manifestOf(undefined)).toBeNull()
  })

  it('should take only what Studio takes when the app is bundled', () => {
    const details = appDetailsOf(MANIFEST)
    expect(appDetailsSchema.safeParse(details).success).toBe(true)
    expect(appDetailsSchema.safeParse({ ...details, name: '' }).success).toBe(false)
    expect(appDetailsSchema.safeParse({ ...details, website: 'http://acme.dev' }).success).toBe(false)
    expect(appDetailsSchema.safeParse({ ...details, hint: 'x'.repeat(101) }).success).toBe(false)
  })
})
