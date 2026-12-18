import { describe, expect, it } from 'vitest'
import { appsCount } from '../apps-count'

describe('appsCount', () => {
  it('should count every app when the search shows them all', () => {
    expect(appsCount(1, 1)).toBe('1 app')
    expect(appsCount(3, 3)).toBe('3 apps')
  })

  it('should say how many of them a search finds', () => {
    expect(appsCount(1, 3)).toBe('1 of 3 apps')
  })
})
