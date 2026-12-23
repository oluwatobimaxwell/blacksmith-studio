import { describe, expect, it, vi } from 'vitest'
import { everyPage } from '../every-page'

const page = (rows: number[], next?: string) => ({ count: 250, next, results: rows })

describe('everyPage', () => {
  it('should read every page until there is no next one and return them as one', async () => {
    const read = vi
      .fn()
      .mockResolvedValueOnce(page([1, 2], '/?page=2'))
      .mockResolvedValueOnce(page([3, 4], '/?page=3'))
      .mockResolvedValueOnce(page([5]))

    const all = await everyPage(read)

    expect(all.results).toEqual([1, 2, 3, 4, 5])
    expect(all.next).toBeUndefined()
    expect(read.mock.calls.map(([n]) => n)).toEqual([1, 2, 3])
  })

  it('should read once when the list fits one page', async () => {
    const read = vi.fn().mockResolvedValueOnce(page([1]))

    expect((await everyPage(read)).results).toEqual([1])
    expect(read).toHaveBeenCalledTimes(1)
  })
})
