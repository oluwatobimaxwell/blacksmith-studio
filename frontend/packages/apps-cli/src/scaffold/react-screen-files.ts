import { routerFiles, STARTER_PAGES } from './pages/router-files.js'

/** A new React app's screens: one entry with its pages, already split as an app grows them. The entry only mounts,
 *  each page composes, each component has its own file, and each call is a hook in `ui/api/`. */
export function reactScreenFiles(name: string): Record<string, string> {
  return {
    'ui/index.html': `<!doctype html>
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
    'ui/main.tsx': `import { renderApp } from '@blacksmith/apps-react'
import { routes } from './router/routes'

renderApp(routes)
`,
    ...routerFiles(STARTER_PAGES),
    'ui/pages/tickets/tickets.tsx': `import { Heading, VStack } from '@blacksmith/apps-ui'
import { OpenTicketCount } from '../../components/open-ticket-count'
import { TicketList } from './components/ticket-list'

export function TicketsPage() {
  return (
    <VStack align="stretch" spacing="sm" p="lg">
      <Heading size="md">${name}</Heading>
      <OpenTicketCount />
      <TicketList />
    </VStack>
  )
}
`,
    'ui/pages/tickets/components/ticket-list.tsx': `import { buildPath } from '@blacksmith/apps-react'
import { ListRow, Skeleton, Text, VStack } from '@blacksmith/apps-ui'
import { useOpenTickets } from '../../../api/use-open-tickets'
import { Path } from '../../../router/paths'

export function TicketList() {
  const tickets = useOpenTickets()

  return (
    <Skeleton isLoaded={!tickets.isPending}>
      <VStack align="stretch" spacing="xs">
        {tickets.data?.results.map((ticket) => (
          <ListRow key={ticket.id} to={buildPath(Path.Ticket, { id: ticket.id })}>
            <Text>{ticket.title}</Text>
          </ListRow>
        ))}
      </VStack>
    </Skeleton>
  )
}
`,
    'ui/pages/ticket/ticket.tsx': `import { useParams } from 'react-router-dom'
import { TicketDetails } from './components/ticket-details'

export function TicketPage() {
  const { id = '' } = useParams()

  return <TicketDetails id={id} />
}
`,
    'ui/pages/ticket/components/ticket-details.tsx': `import { Heading, ListRow, Skeleton, Text, VStack } from '@blacksmith/apps-ui'
import { useTicket } from '../../../api/use-ticket'
import { Path } from '../../../router/paths'

export function TicketDetails({ id }: { id: string }) {
  const ticket = useTicket(id)

  return (
    <VStack align="stretch" spacing="sm" p="lg">
      <ListRow to={Path.Tickets}>
        <Text variant="muted">All open tickets</Text>
      </ListRow>
      <Skeleton isLoaded={!ticket.isPending}>
        <Heading size="md">{ticket.data?.title}</Heading>
        <Text variant="muted">{ticket.data?.code}</Text>
      </Skeleton>
    </VStack>
  )
}
`,
    'ui/pages/not-found/not-found.tsx': `import { Heading, ListRow, Text, VStack } from '@blacksmith/apps-ui'
import { Path } from '../../router/paths'

export function NotFoundPage() {
  return (
    <VStack align="stretch" spacing="sm" p="lg">
      <Heading size="md">This page is not here</Heading>
      <ListRow to={Path.Tickets}>
        <Text>Back to the open tickets</Text>
      </ListRow>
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
    'ui/api/query-keys.ts': `/** The keys of what the screens read from the app's backend, so a change can refresh it. */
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
    'ui/api/use-open-tickets.ts': `import { useStudio } from '@blacksmith/apps-react'

export function useOpenTickets() {
  return useStudio().useGetTickets({ is_open: true })
}
`,
    'ui/api/use-ticket.ts': `import { useStudio } from '@blacksmith/apps-react'

export function useTicket(id: string) {
  return useStudio().useGetTicket({ id })
}
`,
  }
}
