import { AppsUiProvider } from '@blacksmith/apps-ui'
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { StudioValueContext } from './studio-value-context'
import { useConnectedStudio } from './use-connected-studio'

/** Everything an app's screen runs inside: its line to Studio, React Query, and the kit's theme, light or dark as
 *  Studio is. Nothing shows until Studio answers; Studio shows its own placeholder meanwhile. */
export function StudioRoot({ client, children }: { client: QueryClient; children: ReactNode }) {
  const value = useConnectedStudio()
  if (!value) return null
  return (
    <StudioValueContext.Provider value={value}>
      <QueryClientProvider client={client}>
        <AppsUiProvider colorMode={value.context.theme}>{children}</AppsUiProvider>
      </QueryClientProvider>
    </StudioValueContext.Provider>
  )
}
