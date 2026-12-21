/** A new React app's tab, already split as an app grows it: the page and its entry only mount, the screen composes,
 *  each component has its own file, and each call to the app's backend is a hook in `ui/api/`. */
export function reactScreenFiles(name: string): Record<string, string> {
  return {
    'ui/tab/index.html': `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="main.tsx"></script>
  </body>
</html>
`,
    'ui/tab/main.tsx': `import { renderApp } from '@blacksmith/apps-react'
import { TabScreen } from './tab-screen'

renderApp(TabScreen)
`,
    'ui/tab/tab-screen.tsx': `import { Heading, VStack } from '@blacksmith/apps-ui'
import { OpenTicketCount } from '../components/open-ticket-count'

export function TabScreen() {
  return (
    <VStack align="start" spacing="sm" p="lg">
      <Heading size="md">${name}</Heading>
      <OpenTicketCount />
    </VStack>
  )
}
`,
    'ui/components/open-ticket-count.tsx': `import { Skeleton, Text } from '@blacksmith/apps-ui'
import { useTicketSummary } from '../api/use-ticket-summary'

export function OpenTicketCount() {
  const summary = useTicketSummary()

  return (
    <Skeleton isLoaded={!summary.isPending}>
      <Text variant="muted">This project has {summary.data?.open ?? 0} open tickets.</Text>
    </Skeleton>
  )
}
`,
    'ui/api/query-keys.ts': `/** The keys of what the tab reads from the app's backend, so a change can refresh it. */
export const queryKeys = {
  ticketSummary: ['server', 'ticket-summary'],
} as const
`,
    'ui/api/use-ticket-summary.ts': `import { useStudio } from '@blacksmith/apps-react'
import { useQuery } from '@tanstack/react-query'
import type { TicketSummary } from '../../shared/ticket-summary'
import { queryKeys } from './query-keys'

export function useTicketSummary() {
  const studio = useStudio()
  return useQuery({
    queryKey: queryKeys.ticketSummary,
    queryFn: () => studio.server.get<TicketSummary>('ticket-summary'),
  })
}
`,
  }
}
