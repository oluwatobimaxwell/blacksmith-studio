import { describe, expect, it } from 'vitest'
import type { InfiniteData } from '@tanstack/react-query'
import type { Message, PaginatedMessageList } from '@blacksmith/api'
import { upsertMessage } from '../utils/upsert-message'

const message = (id: string, text = id) => ({ id, content_blocks: [{ type: 'text', text }] }) as unknown as Message

function page(results: Message[]): PaginatedMessageList {
  return { count: results.length, total_pages: 1, page: 1, page_size: 20, results }
}

function thread(...pages: Message[][]): InfiniteData<PaginatedMessageList> {
  return { pages: pages.map(page), pageParams: pages.map((_, i) => i + 1) }
}

const ids = (t: InfiniteData<PaginatedMessageList> | undefined) => t?.pages.map((p) => p.results.map((m) => m.id))

describe('upsertMessage', () => {
  it('should put a new message first on the newest page', () => {
    const next = upsertMessage(thread([message('b'), message('a')], [message('z')]), message('c'))

    expect(ids(next)).toEqual([['c', 'b', 'a'], ['z']])
    expect(next?.pages[0]?.count).toBe(3)
  })

  it('should replace a message it already holds, wherever it is', () => {
    const next = upsertMessage(thread([message('b')], [message('a')]), message('a', 'edited'))

    expect(ids(next)).toEqual([['b'], ['a']])
    expect(next?.pages[1]?.results[0]?.content_blocks).toEqual([{ type: 'text', text: 'edited' }])
  })

  it('should leave a thread that has not loaded alone', () => {
    expect(upsertMessage(undefined, message('a'))).toBeUndefined()
  })
})
