import { describe, expect, it } from 'vitest'
import { attributionSource } from '../utils/attribution-source'

describe('attributionSource', () => {
  it('should name the UTM source, else the referring host, else direct, as the server does', () => {
    expect(attributionSource({ utm_source: 'newsletter', referrer: 'https://www.google.com/' })).toBe('newsletter')
    expect(attributionSource({ referrer: 'https://www.google.com/search?q=x' })).toBe('google.com')
    expect(attributionSource(null)).toBe('(direct)')
  })
})
