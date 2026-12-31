# Blacksmith Studio apps SDK

Talk to Studio from an app's screens and from its backend. For a screen in React, use `@blacksmith/apps-react`,
which mounts it and gives every call below as a hook too.

- `@blacksmith/apps-sdk/screen`, in a tab or a card picker: `StudioScreen.connect()` speaks the MCP Apps bridge, and
  gives the screen where it is open, Studio's API as the person using it, its own tools, chat messages, its saved view
  and the card it picks.
- `@blacksmith/apps-sdk/server`, in the app's `server/`: `AppServer` answers Studio's tool calls and events and passes
  every other request on with Studio's API as the person; `StudioBackend` holds the app's storage, files, email and
  AI.

```ts
// ui/app.ts
import { StudioScreen } from '@blacksmith/apps-sdk/screen'

const studio = await StudioScreen.connect()
const tickets = await studio.getTickets({ status: 'todo' })
const ticket = await studio.updateTicket({ id: tickets.results[0].id, title: 'Plan the quarter' })
const greeting = await studio.server.get<string>('hello')
```

Studio's API is typed calls, one per endpoint: `getTickets`, `getTicket`, `createTicket`, `updateTicket`,
`getSprints`, `getArtifacts`, `getArtifact`, `createArtifact` and `updateArtifact`. Each takes one object with the
call's path parameters, query and body together, and resolves with the answer's JSON; a failure throws
`StudioError`, with Studio's status and reason. The types (`AppTicket`, `AppArtifact` and the rest) come from
`@blacksmith/apps-sdk/api`. On a backend the same calls are on `request.studio`, as the person who asked.

`studio.server` reaches the app's own backend with `get`, `post`, `put`, `patch` and `delete`: `server.get('hello')` is its `/hello`.

```ts
// server/index.ts
import { AppServer } from '@blacksmith/apps-sdk/server'
import { routes } from './routes'
import { tools } from './tools'

new AppServer({ routes, tools, onEvent: (event) => console.log(event.type) }).listen()
```

A route is one of the app's own calls, each in its own file under `server/routes/`: `{ method, path, run }`, with
`:name` parts in its path. `run` gets `{ request, params, body }` and what it returns is answered as JSON, or 204 for
nothing; throwing `RouteRefusal(status, reason)` answers that status with `{ detail: reason }`. A request no route
matches goes to `handle`, when there is one. The app's storage, files, email and AI are on `request.backend`.

```ts
// server/routes/add-note.ts
import { RouteRefusal, type AppRoute } from '@blacksmith/apps-sdk/server'
import { Notes } from '../services/notes'

export const addNote: AppRoute<{ text?: string }> = {
  method: 'POST',
  path: '/notes',
  run: ({ request, body }) => {
    if (!body.text?.trim()) throw new RouteRefusal(400, 'Write a note first.')
    return new Notes(request.backend).add(body.text)
  },
}
```

## Email

An app can email any address with Studio's own mail, once its manifest asks for
`{ "scope": "email:send", "reason": "..." }` and the workspace's admin grants it. Send as the person who asked with
`request.studio.email.send(...)`, or as the app itself with `request.backend.email.send(...)` (or
`StudioBackend.fromEnv(...).email.send(...)`) for mail no one's request started, such as a reminder on a timer.

```ts
// server/routes/send-for-signing.ts
import type { AppRoute } from '@blacksmith/apps-sdk/server'

export const sendForSigning: AppRoute<{ id: string; email: string }> = {
  method: 'POST',
  path: '/agreements/:id/send',
  run: ({ request, params, body }) =>
    request.studio.email.send({
      to: [body.email],
      subject: 'Your agreement is ready to sign',
      text: 'Hi,\n\nThe agreement is ready for your signature.',
      action: { label: 'Review and sign', url: `https://example.com/agreements/${params.id}` },
      key: `agreement-${params.id}`,
    }),
}
```

- `to` is 1 to 10 addresses; each gets an email of its own. `subject` is one line (at most 150 characters), `text` at
  most 10,000 with its line breaks kept, and `action` at most one button. It is text, not HTML: Studio lays it out in
  its own template, from its own address under the app's name, with an Unsubscribe link.
- The answer is `{ emails: [{ id, to, state }] }`, in the order given: `queued`, or `suppressed` where the address
  unsubscribed from the workspace's apps and is not sent to.
- `key` names the send: sent again with the same key, an address already sent it gets nothing more, so retry freely.
- A workspace's app may send 200 emails a day, and 10 a day to one address. Past either, `send` throws a
  `StudioError` of 429 saying when it may send again; without the grant, one of 403.

## Regenerating the typed calls

The calls and their types are generated from Studio's schema, one folder per API date under `src/api/generated/`.
With Studio's backend running:

```sh
npm run generate                # from the dev backend's schema
npm run generate -- schema.json # or from a file
```
