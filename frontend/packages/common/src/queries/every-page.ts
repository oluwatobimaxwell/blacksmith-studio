import { MAX_PAGE_SIZE } from './pagination'

interface Page<T> {
  count: number
  next?: string | null
  results: T[]
}

/** Every page of a list read one after another at the server's ceiling, as one page holding them all: for a caller
 *  that reads the list as a complete set. `read` fetches page `page` of `MAX_PAGE_SIZE`. */
export async function everyPage<T, P extends Page<T>>(
  read: (page: number, pageSize: number) => Promise<P>,
): Promise<P> {
  const first = await read(1, MAX_PAGE_SIZE)
  const results = [...first.results]
  let last: P = first
  for (let page = 2; last.next; page += 1) {
    last = await read(page, MAX_PAGE_SIZE)
    results.push(...last.results)
  }
  return { ...first, next: undefined, results }
}
