# Blacksmith Studio apps in React

Build a Studio app's screen in React. `renderApp` mounts it with everything around it: its line to Studio, React
Query, and Studio's UI kit, light or dark as Studio is. The app only renders.

```tsx
// ui/main.tsx
import { renderApp } from '@blacksmith/apps-react'
import { App } from './app'

renderApp(App)
```

```tsx
// ui/app.tsx
import { useStudio } from '@blacksmith/apps-react'
import { Button, Heading, Text, VStack } from '@blacksmith/apps-ui'

export function App() {
  const studio = useStudio()
  const tickets = studio.useGetTickets({ is_open: true })
  const create = studio.useCreateTicket()

  return (
    <VStack align="start" p="lg">
      <Heading size="md">Open tickets: {tickets.data?.count ?? '…'}</Heading>
      <Button onClick={() => create.mutate({ title: 'Plan the quarter' })}>Add a ticket</Button>
      {create.error && <Text variant="muted">{create.error.message}</Text>}
    </VStack>
  )
}
```

- `useStudio()` is the screen's line to Studio: the typed calls (`studio.getTickets(...)`), the app's own backend
  (`studio.server.get('hello')`), tools, chat messages and its saved view, with a hook for each call.
- A call that reads has a query hook, `studio.useGetTickets(args?, options?)`, typed by Studio's schema.
- A call that changes has a mutation hook, `studio.useCreateTicket(options?)`. A change reads its resource's answers
  again, so the list above shows the new ticket.
- `useStudioContext()` is where the screen is open: its project, chat and theme, kept up to date.

`blacksmith-apps init` starts a new app this way.
