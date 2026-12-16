import { describe, expect, it } from 'vitest'
import { Path } from '@/router/paths'
import { PROJECT_RAIL_PAGES } from '../project-rail-pages'
import { railBadgeOf } from '../rail-badge-of'

describe('PROJECT_RAIL_PAGES', () => {
  it('should leave the codebase off the rail, since it opens from the home', () => {
    expect(PROJECT_RAIL_PAGES.map((page) => page.label)).not.toContain('Codebase')
  })

  it('should draw the studio at the foot of the rail, where the settings were', () => {
    const drawn = PROJECT_RAIL_PAGES.filter((page) => !page.isHidden)

    expect(drawn[drawn.length - 1]).toMatchObject({ path: Path.ProjectStudio, label: 'Studio', section: 'foot' })
  })

  it('should keep the settings off the rail but with their sidebar, for their pages opened from the project menu', () => {
    const settings = PROJECT_RAIL_PAGES.find((page) => page.path === Path.ProjectSettings)

    expect(settings).toMatchObject({ isHidden: true })
    expect(settings?.sidebar).toBeDefined()
  })
})

describe('railBadgeOf', () => {
  it('should say what a count means in the page name, since the number is not read out', () => {
    expect(railBadgeOf('Docs', { tone: 'accent', count: 2, label: '2 unread docs' })).toEqual({
      label: 'Docs: 2 unread docs',
      badge: { count: 2, tone: 'accent' },
    })
    expect(railBadgeOf('Docs', undefined)).toEqual({ label: 'Docs' })
  })
})
