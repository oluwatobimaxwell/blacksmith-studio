import { SearchLayer as SharedSearchLayer } from '@blacksmith/common/search'
import { SEARCH_ROUTES } from './search-routes'

export function SearchLayer() {
  return <SharedSearchLayer routes={SEARCH_ROUTES} />
}
