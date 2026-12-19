import { describe, expect, it } from 'vitest'
import type { AppBundleReview } from '@blacksmith/api'
import { installerChoiceOf, installerHeading, NO_BUNDLE, pickedStep, reviewAdds } from '../installer'

const review = (over: Partial<AppBundleReview> = {}): AppBundleReview => ({
  id: 'acme.roadmap',
  name: 'Roadmap',
  version: '1.2.0',
  author: 'Acme Tools',
  category: 'Planning',
  release_notes: '',
  group: { label: 'Roadmap', hint: 'Plan the quarter', section: 'Work', icon: 'map' },
  shows_in: ['chat'],
  tools: [{ name: 'add_milestone', description: 'Adds a milestone' }],
  skills: [],
  connect: [],
  calls: [],
  permissions: [
    {
      scope: 'tickets:read',
      area: 'tickets',
      access: 'read',
      label: 'Read tickets',
      reason: 'r',
      is_optional: false,
      is_granted: true,
      is_new: false,
    },
    {
      scope: 'artifacts:change',
      area: 'artifacts',
      access: 'change',
      label: 'Read and change artifacts',
      reason: 'r',
      is_optional: true,
      is_granted: true,
      is_new: false,
    },
    {
      scope: 'code:read',
      area: 'code',
      access: 'read',
      label: 'Read code',
      reason: 'r',
      is_optional: true,
      is_granted: false,
      is_new: true,
    },
  ],
  installed: null,
  ...over,
})

describe('installer utils', () => {
  it('should list the tab, then tools, and leave out skills it has none of', () => {
    expect(reviewAdds(review()).map((add) => add.title)).toEqual(['A Roadmap tab', '1 tool for the agent'])
  })

  it('should start a new app on every project with the optional permissions it was given', () => {
    expect(installerChoiceOf(review())).toEqual({ optional: ['artifacts:change'], selection: 'all', projects: [] })
  })

  it('should start an update with the projects the workspace chose', () => {
    const installed = { id: 'i1', version: '1.1.0', project_selection: 'selected' as const, projects: ['p1'] }
    expect(installerChoiceOf(review({ installed }))).toMatchObject({ selection: 'selected', projects: ['p1'] })
  })

  it('should put a picked bundle on the step it has reached', () => {
    const named = { ...NO_BUNDLE, fileName: 'roadmap.zip' }

    expect([
      pickedStep(NO_BUNDLE),
      pickedStep(named),
      pickedStep({ ...named, uploadId: 'u1', review: review() }),
      pickedStep({ ...named, refusal: 'Already uploaded.' }),
    ]).toEqual(['choose', 'checking', 'review', 'refused'])
  })

  it('should title each step', () => {
    expect(installerHeading('choose', null, '').title).toBe('Add an app')
    expect(installerHeading('checking', null, 'roadmap.zip').description).toBe('Checking roadmap.zip')
    expect(installerHeading('review', review(), '')).toEqual({
      title: 'Add Roadmap',
      description: 'Version 1.2.0, by Acme Tools',
    })
    const installed = { id: 'i1', version: '1.1.0', project_selection: 'all' as const, projects: [] }
    expect(installerHeading('review', review({ installed }), '').description).toBe('1.1.0 to 1.2.0, by Acme Tools')
    expect(installerHeading('done', review({ installed }), '').title).toBe('Roadmap is updated')
  })

  it('should leave out the author when the app names none', () => {
    expect(installerHeading('review', review({ author: '' }), '').description).toBe('Version 1.2.0')
  })
})
