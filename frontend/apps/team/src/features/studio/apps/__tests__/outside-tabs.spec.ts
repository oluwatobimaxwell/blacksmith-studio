import { describe, expect, it } from 'vitest'
import type { ProjectApp } from '@blacksmith/api'
import { isOutsidePage, studioPageOf } from '../../screen/utils/studio-pages'
import { outsideTabsOf } from '../utils/outside-tabs'

const roadmap: ProjectApp = {
  id: 'i1',
  app: 'acme.roadmap',
  outside: {
    name: 'Roadmap',
    version: '1.0.0',
    is_reviewed: false,
    group: { label: 'Roadmap', hint: 'Plan the quarter', section: 'Ship', icon: 'unknown-icon' },
    shows_in: ['chat', 'task'],
    screen_url: 'http://abc.apps.localhost/1.0.0/index.html',
  },
}

describe('outside apps in the studio', () => {
  it('should add one offered tab per app, from its manifest', () => {
    const [tab] = outsideTabsOf([roadmap])

    expect(tab).toMatchObject({
      value: 'acme.roadmap',
      label: 'Roadmap',
      hint: 'Plan the quarter',
      group: 'Ship',
      shows: ['chat', 'task'],
      isUnlisted: false,
    })
    expect(tab?.icon).toBeTruthy()
  })

  it('should tell an outside page from a built-in one by its dot', () => {
    expect(isOutsidePage('acme.roadmap')).toBe(true)
    expect(isOutsidePage('tickets')).toBe(false)
    expect(isOutsidePage(undefined)).toBe(false)
  })

  it('should keep an outside page named in a view, and drop a page Studio does not have', () => {
    expect(studioPageOf('acme.roadmap')).toBe('acme.roadmap')
    expect(studioPageOf('tickets')).toBe('tickets')
    expect(studioPageOf('nothing')).toBeNull()
  })
})
