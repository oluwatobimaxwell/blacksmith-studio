/**
 * Which files the empty state offers to open.
 *
 * Suggestions come from the repository root, which is the folder the
 * tree has already fetched, so the list costs nothing and is drawn
 * from what is really in the repository rather than from names we
 * hope are there.
 */
import { describe, expect, it } from 'vitest'
import type { CodebaseDirEntry } from '@blacksmith/api'
import { startingPoints } from '../utils/starting-points'

function entries(...names: [string, 'dir' | 'file'][]): CodebaseDirEntry[] {
  return names.map(([name, type]) => ({ name, type, size_bytes: 0 }))
}

describe('startingPoints', () => {
  it('should put the README first wherever it sits in the listing', () => {
    const picked = startingPoints(entries(['docker-compose.yml', 'file'], ['README.md', 'file'], ['Makefile', 'file']))

    expect(picked[0]).toBe('README.md')
  })

  it('should offer files only, never folders', () => {
    // A folder cannot be opened in the viewer, so suggesting one
    // would be a link to nothing.
    const picked = startingPoints(entries(['backend', 'dir'], ['frontend', 'dir'], ['README.md', 'file']))

    expect(picked).toEqual(['README.md'])
  })

  it('should leave out what nobody opens to understand a project', () => {
    const picked = startingPoints(
      entries(
        ['package-lock.json', 'file'],
        ['poetry.lock', 'file'],
        ['LICENSE', 'file'],
        ['docker-compose.yml', 'file'],
      ),
    )

    expect(picked).toEqual(['docker-compose.yml'])
  })

  it('should stop before the list becomes a second file tree', () => {
    const many = entries(...(Array.from({ length: 9 }, (_, i) => [`file${i}.md`, 'file']) as [string, 'file'][]))

    expect(startingPoints(many)).toHaveLength(4)
  })

  it('should answer with nothing rather than break on an empty root', () => {
    expect(startingPoints(undefined)).toEqual([])
    expect(startingPoints([])).toEqual([])
  })
})
