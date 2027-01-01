import { useEffect, type ComponentType } from 'react'
import { useLocation, useNavigate, useRouteError } from 'react-router-dom'
import { useStudio } from '../root/use-studio'
import type { ScreenErrorPageProps } from './screen-error-page-props'

interface Props {
  page: ComponentType<ScreenErrorPageProps>
}

/** What an app's pages show when one throws while drawing or loading: the error page, with Studio told once. Trying
 *  again opens the same page afresh, keeping what the screen already read. */
export function RouteError({ page: Page }: Props) {
  const error = useRouteError()
  const studio = useStudio()
  const navigate = useNavigate()
  const location = useLocation()
  useEffect(() => studio.reportError(error), [studio, error])
  return <Page error={error} retry={() => navigate(location, { replace: true })} />
}
