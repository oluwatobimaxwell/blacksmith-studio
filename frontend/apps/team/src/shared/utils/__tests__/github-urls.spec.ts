import { describe, expect, it } from 'vitest'
import { githubBranchUrl, githubPullOf, githubRepoUrl } from '../github-urls'

describe('github urls', () => {
  it('should link a repository and its branch, or nothing without one', () => {
    expect(githubRepoUrl('acme/ledger')).toBe('https://github.com/acme/ledger')
    expect(githubBranchUrl('acme/ledger', 'fix/dates')).toBe('https://github.com/acme/ledger/tree/fix/dates')
    expect(githubRepoUrl('')).toBeNull()
    expect(githubBranchUrl('acme/ledger', '')).toBeNull()
  })

  it('should read a pull request back out of its link, and nothing out of any other', () => {
    expect(githubPullOf('https://github.com/acme/ledger/pull/321')).toEqual({ repo: 'acme/ledger', number: 321 })
    expect(githubPullOf('https://github.com/acme/ledger/tree/main')).toBeNull()
    expect(githubPullOf(undefined)).toBeNull()
  })
})
