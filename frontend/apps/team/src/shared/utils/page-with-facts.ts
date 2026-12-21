import { byPage } from './by-page'

/** A page's lists in a wide column with its facts in a narrow one beside them, once the page has room for both; the
 *  facts under the lists below that. */
export const PAGE_WITH_FACTS = byPage({
  base: { gridTemplateColumns: 'minmax(0, 1fr)' },
  lg: { gridTemplateColumns: 'minmax(0, 1fr) 280px' },
})
