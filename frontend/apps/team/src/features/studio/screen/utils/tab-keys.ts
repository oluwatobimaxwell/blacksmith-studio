import { studioPageOf, type StudioPage } from './studio-pages'

/** What parts a page's name from the copy's number in a tab's key, as `artifacts~2`. */
const COPY = '~'

/** The page a tab shows, by its key; none for a key the studio does not have. */
export const tabPageOf = (key: string | undefined): StudioPage | null => studioPageOf(key?.split(COPY)[0])

/** The key of a new tab of `page`: the page itself while no tab has it, else its next free copy. */
export function newTabKey(page: StudioPage, keys: readonly string[]): string {
  if (!keys.includes(page)) return page
  let copy = 2
  while (keys.includes(`${page}${COPY}${copy}`)) copy += 1
  return `${page}${COPY}${copy}`
}
