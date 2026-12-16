import { describe, expect, it } from 'vitest'
import { nextRepoName } from '../next-repo-name'

describe('nextRepoName', () => {
  it('should count from two, because harbour-1 reads as a series', () => {
    expect(nextRepoName('harbour')).toBe('harbour-2')
  })

  it('should bump a suffix it already has', () => {
    expect(nextRepoName('harbour-2')).toBe('harbour-3')
    expect(nextRepoName('harbour-9')).toBe('harbour-10')
  })

  it('should leave a name that merely contains digits alone', () => {
    expect(nextRepoName('web3')).toBe('web3-2')
    expect(nextRepoName('clinic-v2-app')).toBe('clinic-v2-app-2')
  })

  it('should ignore surrounding space', () => {
    expect(nextRepoName('  harbour  ')).toBe('harbour-2')
  })
})
