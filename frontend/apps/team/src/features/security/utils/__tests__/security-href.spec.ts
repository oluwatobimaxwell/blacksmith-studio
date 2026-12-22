import { describe, expect, it } from 'vitest'
import { securityHref } from '../security-href'

describe('securityHref', () => {
  it('should leave the defaults out of the address', () => {
    expect(securityHref('/w/projects/p/security', { tab: 'open', place: null })).toBe('/w/projects/p/security')
  })

  it('should name the tab, the place and the fix open', () => {
    expect(securityHref('/s', { tab: 'muted', place: 'frontend', threat: 'a|b' })).toBe(
      '/s?tab=muted&place=frontend&threat=a%7Cb',
    )
  })

  it('should name the map in place of a tab of threats', () => {
    expect(securityHref('/s', { tab: 'fixed', place: 'frontend', isMap: true })).toBe('/s?tab=map&place=frontend')
  })
})
