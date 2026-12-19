import { AppsUiProvider } from '@blacksmith/apps-ui'
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { StudioUnreachable } from './studio-unreachable'
import { StudioValueContext } from './studio-value-context'
import { useConnectedStudio } from './use-connected-studio'

/** Everything an app's screen runs inside: its line to Studio, React Query, the kit's theme, light or dark as Studio
 *  is, and a router of its own, which the kit's linking rows need and the app may use for its own pages. Nothing
 *  shows until Studio answers, as Studio shows its own placeholder meanwhile; if Studio refuses, a short notice. */
export function StudioRoot({ client, children }: { client: QueryClient; children: ReactNode }) {
  const { value, failed } = useConnectedStudio()
  if (failed) return <StudioUnreachable />
  if (!value) return null
  return (
    <StudioValueContext.Provider value={value}>
      <QueryClientProvider client={client}>
        <AppsUiProvider colorMode={value.context.theme}>
          <MemoryRouter>{children}</MemoryRouter>
        </AppsUiProvider>
      </QueryClientProvider>
    </StudioValueContext.Provider>
  )
}
