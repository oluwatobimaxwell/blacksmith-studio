import { QueryClient } from '@tanstack/react-query'
import type { ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { reportCrash } from '@blacksmith/apps-sdk/screen'
import type { RouteObject } from 'react-router-dom'
import { ScreenErrorPage } from '../errors/screen-error-page'
import type { ScreenErrorPageProps } from '../errors/screen-error-page-props'
import { appRouting } from '../router/app-routing'
import { StudioRoot } from './studio-root'

export interface RenderAppOptions {
  /** Where to mount; `#root` by default, made if the page has none. */
  element?: HTMLElement
  /** React Query's client, to set its defaults; one with Studio's defaults otherwise. */
  queryClient?: QueryClient
  /** The page shown when one of the app's pages throws while drawing: `ScreenErrorPage` by default. */
  errorPage?: ComponentType<ScreenErrorPageProps>
}

/** Mounts an app's screens with everything around them, so they only render: `renderApp(routes)`, the app's pages,
 *  each opened on the route Studio names; or `renderApp(App)`, one component. Inside, `useStudio()` gives Studio's API
 *  and its hooks, and the kit's components from `@blacksmith/apps-ui` are themed; a page that throws shows the error page, and one that takes the screen down is shown by Studio. */
export function renderApp(app: ComponentType | RouteObject[], options: RenderAppOptions = {}) {
  const element =
    options.element ??
    document.getElementById('root') ??
    document.body.appendChild(Object.assign(document.createElement('div'), { id: 'root' }))
  const client =
    options.queryClient ?? new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } })
  // An error no boundary caught unmounts the whole screen: React says so here, and Studio shows it in the screen's place.
  createRoot(element, { onUncaughtError: reportCrash }).render(
    <StudioRoot client={client}>{appRouting(app, options.errorPage ?? ScreenErrorPage)}</StudioRoot>,
  )
}
