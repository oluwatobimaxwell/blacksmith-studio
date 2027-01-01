# Blacksmith Studio apps in React

Build a Studio app's screens in React. `renderApp` mounts its pages with everything around them: its line to Studio,
React Query, Studio's UI kit, light or dark as Studio is, and a router. Each place the app adds to Studio, its tab and
each composer card, opens on the route its manifest names (`"tab": { "route": "/" }`). The pages only render.

```tsx
// ui/main.tsx
import { renderApp } from '@blacksmith/apps-react'
import { ErrorPage } from './pages/error/error'
import { routes } from './router/routes'

renderApp(routes, { errorPage: ErrorPage })
```

```tsx
// ui/router/paths.ts and ui/router/routes.tsx
export enum Path {
  Tickets = '/',
  Ticket = '/tickets/:id',
}

export const routes: RouteObject[] = [
  { path: Path.Tickets, lazy: async () => ({ Component: (await import('../pages/tickets/tickets')).TicketsPage }) },
  { path: Path.Ticket, lazy: async () => ({ Component: (await import('../pages/ticket/ticket')).TicketPage }) },
]
```

```tsx
// ui/pages/tickets/tickets.tsx
import { buildPath, useStudio } from '@blacksmith/apps-react'
import { ListRow, Text, VStack } from '@blacksmith/apps-ui'
import { Path } from '../../router/paths'

export function TicketsPage() {
  const tickets = useStudio().useGetTickets({ is_open: true })

  return (
    <VStack align="stretch" p="lg">
      {tickets.data?.results.map((ticket) => (
        <ListRow key={ticket.id} to={buildPath(Path.Ticket, { id: ticket.id })}>
          <Text>{ticket.title}</Text>
        </ListRow>
      ))}
    </VStack>
  )
}
```

- Each page is its own chunk, loaded when it opens: a tab doesn't load a card's code.
- `buildPath(Path.Ticket, { id })` fills in a path's parameters; a path is never written out by hand.
  `blacksmith-apps add page <name>` adds a page, its path and its route.
- `renderApp(App)` still mounts one component, as apps made before pages do.
- A page that throws while drawing or loading shows the error page in its place, with a way to try again, and Studio
  is told, so whoever builds the app can ask the agent to fix it. `ScreenErrorPage` is the default; pass your own as
  `errorPage` (it gets `{ error, retry }`). Don't catch an error only to hide it.
- `useStudio()` is the screen's line to Studio: the typed calls (`studio.getTickets(...)`), the app's own backend
  (`studio.server.get('hello')`), tools, chat messages and its saved view, with a hook for each call.
- A call that reads has a query hook, `studio.useGetTickets(args?, options?)`, typed by Studio's schema.
- A call that changes has a mutation hook, `studio.useCreateTicket(options?)`. A change reads its resource's answers
  again, so the list above shows the new ticket.
- `useStudioContext()` is where the screen is open: its project, chat and theme, kept up to date.

`blacksmith-apps init` starts a new app this way.
