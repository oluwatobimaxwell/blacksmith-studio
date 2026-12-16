import { describe, expect, it } from 'vitest'
import { resolveTarget, toSameAppPath } from '../resolve-target'

describe('resolveTarget', () => {
  it('should treat a bare path as an internal target', () => {
    expect(resolveTarget('/w1/projects/p1/sprints/s1')).toEqual({
      kind: 'internal',
      to: '/w1/projects/p1/sprints/s1',
    })
  })

  it('should collapse a protocol-relative bare path so its first segment is not read as a host', () => {
    // Baked from an empty workspace segment: `{host}//projects/…` → the
    // stored value can arrive as `//projects/…`. Left alone the browser
    // would treat `projects` as the host and fail to resolve it.
    expect(resolveTarget('//projects/p1/sprints/s1')).toEqual({
      kind: 'internal',
      to: '/projects/p1/sprints/s1',
    })
  })

  it('should unwrap a same-host absolute URL to a same-app path', () => {
    const { host, protocol } = window.location
    expect(resolveTarget(`${protocol}//${host}/w1/projects/p1`)).toEqual({ kind: 'internal', to: '/w1/projects/p1' })
  })

  it('should collapse the double slash of a same-host URL with an empty workspace segment', () => {
    const { host, protocol } = window.location
    expect(resolveTarget(`${protocol}//${host}//projects/p1/sprints/s1`)).toEqual({
      kind: 'internal',
      to: '/projects/p1/sprints/s1',
    })
  })

  it('should preserve query and hash on an internal target', () => {
    const { host, protocol } = window.location
    expect(resolveTarget(`${protocol}//${host}/w1/docs?tab=live#top`)).toEqual({
      kind: 'internal',
      to: '/w1/docs?tab=live#top',
    })
  })

  it('should route a different-host absolute URL to an external new-tab target', () => {
    expect(resolveTarget('https://example.com/docs')).toEqual({
      kind: 'external',
      href: 'https://example.com/docs',
    })
  })
})

describe('toSameAppPath', () => {
  it('should collapse a leading run of slashes to a single slash', () => {
    expect(toSameAppPath('//projects/p1')).toBe('/projects/p1')
    expect(toSameAppPath('///a/b')).toBe('/a/b')
  })

  it('should leave a single-slash path unchanged', () => {
    expect(toSameAppPath('/w1/projects/p1')).toBe('/w1/projects/p1')
  })
})
