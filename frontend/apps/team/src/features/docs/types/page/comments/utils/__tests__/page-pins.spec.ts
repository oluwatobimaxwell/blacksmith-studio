import { describe, expect, it } from 'vitest'
import { StatusE46Enum, type ArtifactThread } from '@blacksmith/api'
import { pageSelector } from '../page-anchor'
import { pagePins, pinnedSelectors } from '../page-pins'

const thread = (id: string, anchor: unknown, status: StatusE46Enum = StatusE46Enum.OPEN) =>
  ({ id, anchor, status }) as ArtifactThread

describe('page comment pins', () => {
  it('should read a thread on an element by its selector and one on the whole page as none', () => {
    expect(pageSelector({ selector: 'main > h1' })).toBe('main > h1')
    expect(pageSelector({})).toBeNull()
    expect(pageSelector(null)).toBeNull()
  })

  it('should follow each open thread element once', () => {
    const threads = [
      thread('a', { selector: 'h1' }),
      thread('b', { selector: 'h1' }),
      thread('c', {}),
      thread('d', { selector: 'p' }, StatusE46Enum.RESOLVED),
    ]

    expect(pinnedSelectors(threads)).toEqual(['h1'])
  })

  it('should pin an open thread at its element top right corner and leave out what the page lacks', () => {
    const threads = [thread('a', { selector: 'h1' }), thread('b', { selector: '.gone' }), thread('c', {})]

    expect(pagePins(threads, { h1: { x: 10, y: 20, width: 100, height: 30 }, '.gone': null })).toEqual([
      { id: 'a', left: 110, top: 20 },
    ])
  })
})
