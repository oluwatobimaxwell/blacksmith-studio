import { describe, expect, it } from 'vitest'
import { appDetailSectionsWithErrors, appDetailStep, appDetailSummaries } from '../app-details-sections'

const DETAILS = {
  name: 'Roadmap',
  description: "The quarter's plan",
  label: 'Roadmap',
  hint: 'Plan the quarter',
  section: 'Work' as const,
  website: 'https://acme.dev/roadmap',
  support: '',
}

describe('appDetailSummaries', () => {
  it('should say what each section holds while folded', () => {
    expect(appDetailSummaries(DETAILS, { src: 'data:x', isChanged: false })).toEqual({
      icon: 'Its own icon',
      about: "The quarter's plan",
      menu: 'Roadmap in Work',
      links: 'acme.dev',
    })
  })

  it('should leave a section with nothing in it unticked, and say when the icon changes', () => {
    const empty = appDetailSummaries({ ...DETAILS, website: '' }, { src: '', isChanged: false })
    expect([empty.icon, empty.links]).toEqual(['', ''])
    expect(appDetailSummaries(DETAILS, { src: 'data:x', isChanged: true }).icon).toBe('New icon, saved with the rest')
    expect(appDetailSummaries(DETAILS, { src: '', isChanged: true }).icon).toBe('Removed: its glyph shows instead')
  })
})

describe('appDetailSectionsWithErrors', () => {
  it('should open the sections whose fields have errors', () => {
    expect(appDetailSectionsWithErrors({ hint: { type: 'too_small' }, support: { type: 'invalid' } })).toEqual([2, 3])
  })
})

describe('appDetailStep', () => {
  it('should number a section from one', () => {
    const summaries = appDetailSummaries(DETAILS, { src: '', isChanged: false })
    expect(appDetailStep('about', summaries)).toMatchObject({ index: 2, title: 'About', summary: summaries.about })
  })
})
