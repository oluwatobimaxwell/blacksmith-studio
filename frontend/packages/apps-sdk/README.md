# Blacksmith Studio apps SDK

Talk to Studio from an app's screens and from its backend. For a screen in React, use `@blacksmith/apps-react`,
which mounts it and gives every call below as a hook too.

- `@blacksmith/apps-sdk/screen`, in a tab or a card picker: `StudioScreen.connect()` speaks the MCP Apps bridge, and
  gives the screen where it is open, Studio's API as the person using it, its own tools, chat messages, its saved view
  and the card it picks.
- `@blacksmith/apps-sdk/server`, in the app's `server/`: `AppServer` answers Studio's tool calls and events and passes
  every other request on with Studio's API as the person; `StudioBackend` holds the app's storage, files and AI.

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

`studio.server` reaches the app's own backend: `server.get('hello')` is its `/hello`.

```js
// server/index.js
import { AppServer } from '@blacksmith/apps-sdk/server'

new AppServer({
  tools: [{ name: 'greet', inputSchema: { type: 'object' }, run: ({ name }) => `Hello, ${name}.` }],
  onEvent: (event) => console.log(event.type),
}).listen()
```

## Regenerating the typed calls

The calls and their types are generated from Studio's schema, one folder per API date under `src/api/generated/`.
With Studio's backend running:

```sh
npm run generate                # from the dev backend's schema
npm run generate -- schema.json # or from a file
```
