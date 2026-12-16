import { describe, expect, it } from 'vitest'
import { isOffered, STUDIO_PAGES, studioPageOf, studioPagesFor } from '../utils/studio-pages'

const pagesOf = (kind: 'task' | 'session' | 'chat') => studioPagesFor(kind).map((page) => page.value)

describe('studio pages', () => {
  it('should open the code review as a tab without offering it in the launcher or the "+" menu', () => {
    expect(studioPageOf('reviewer')).toBe('reviewer')
    expect(STUDIO_PAGES.filter(isOffered).map((page) => page.value)).not.toContain('reviewer')
    expect(STUDIO_PAGES.filter(isOffered).map((page) => page.value)).toContain('review')
  })

  it('should give a plain chat only the pages for reading and managing the project', () => {
    expect(pagesOf('chat')).toEqual(['tickets', 'artifacts', 'code', 'security', 'infrastructures'])
  })

  it("should leave a chat's own pages out of a ticket's studio", () => {
    expect(pagesOf('task')).not.toContain('tickets')
    expect(pagesOf('task')).not.toContain('artifacts')
    expect(pagesOf('task')).toContain('changes')
  })

  it('should give a code chat every page', () => {
    expect(pagesOf('session')).toEqual(STUDIO_PAGES.map((page) => page.value))
  })
})
