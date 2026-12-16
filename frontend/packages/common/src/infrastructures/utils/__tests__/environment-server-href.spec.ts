import { describe, expect, it } from 'vitest'
import { environmentServerHref } from '../environment-server-href'

describe('environmentServerHref', () => {
  it('should give an environment its Servers, or one server on its own page', () => {
    expect(environmentServerHref('/w/projects/p/infrastructures/t')).toBe('/w/projects/p/infrastructures/t/servers')
    expect(environmentServerHref('/w/projects/p/infrastructures/t', 's1')).toBe(
      '/w/projects/p/infrastructures/t/servers/s1',
    )
  })
})
