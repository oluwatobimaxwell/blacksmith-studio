import { QueryClient } from '@tanstack/react-query'
import type { ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { StudioRoot } from './studio-root'

export interface RenderAppOptions {
  /** Where to mount; `#root` by default, made if the page has none. */
  element?: HTMLElement
  /** React Query's client, to set its defaults; one with Studio's defaults otherwise. */
  queryClient?: QueryClient
}

/** Mounts an app's screen with everything around it, so `App` only renders: `renderApp(App)`. Inside it,
 *  `useStudio()` gives Studio's API and its hooks, and the kit's components from `@blacksmith/apps-ui` are themed. */
export function renderApp(App: ComponentType, options: RenderAppOptions = {}) {
  const element =
    options.element ??
    document.getElementById('root') ??
    document.body.appendChild(Object.assign(document.createElement('div'), { id: 'root' }))
  const client =
    options.queryClient ?? new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } })
  createRoot(element).render(
    <StudioRoot client={client}>
      <App />
    </StudioRoot>,
  )
}
