import { describe, expect, it } from 'vitest'
import type { CodebaseSearch } from '@blacksmith/api'
import { searchPlace, searchSummary } from '../utils/search-summary'

const found = (over: Partial<CodebaseSearch>) =>
  ({
    query: 'x',
    files: [{ path: 'a', matches: [], truncated: false }],
    total: 1,
    truncated: false,
    scope: 'branch',
    ...over,
  }) as CodebaseSearch

describe('searchSummary', () => {
  it('should count the results and the files they are in', () => {
    expect(searchSummary(found({ total: 1 }))).toBe('1 result in 1 file')
  })

  it('should say when more matched than are listed', () => {
    expect(searchSummary(found({ total: 400, truncated: true }))).toBe('More than 400 results in 1 file')
  })

  it('should say plainly when nothing matched', () => {
    expect(searchSummary(found({ total: 0, files: [] }))).toBe('No results')
  })
})

describe('searchPlace', () => {
  it('should name the branch, and say when the machine was searched with what it has not pushed', () => {
    expect(searchPlace('branch', 'feat/a')).toEqual({ branch: 'feat/a', text: '' })
    expect(searchPlace('machine', 'feat/a')).toEqual({
      branch: 'feat/a',
      text: ' on the agent computer, with what is not pushed',
    })
    expect(searchPlace('machine', '')).toEqual({ branch: '', text: 'the agent computer, with what is not pushed' })
    expect(searchPlace('default_branch', 'feat/a').text).toBe('the default branch, until this ticket has one')
  })
})
