import { Outlet } from 'react-router-dom'
import { SearchPalette } from './palette'
import { SearchProvider } from './search-provider'
import { SearchRoutesProvider, type SearchRoutes } from './search-routes'

/**
 * Pathless route element wrapping every authenticated surface, so the
 * palette is reachable from all of them and `useNavigate` inside it
 * resolves against the same router.
 */
export function SearchLayer({ routes }: { routes: SearchRoutes }) {
  return (
    <SearchRoutesProvider routes={routes}>
      <SearchProvider>
        <Outlet />
        <SearchPalette />
      </SearchProvider>
    </SearchRoutesProvider>
  )
}
