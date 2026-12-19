# Blacksmith Studio apps SDK

Talk to Studio from an app's screens and from its backend.

- `@blacksmith/apps-sdk/screen`, in a tab or a card picker: `StudioScreen.connect()` speaks the MCP Apps bridge, and
  gives the screen where it is open, Studio's API as the person using it, its own tools, chat messages, its saved view
  and the card it picks.
- `@blacksmith/apps-sdk/server`, in the app's `server/`: `AppServer` answers Studio's tool calls and events and passes
  every other request on with Studio's API as the person; `StudioBackend` holds the app's storage, files and AI.

```js
// ui/app.js
import { StudioScreen } from '@blacksmith/apps-sdk/screen'

const studio = await StudioScreen.connect()
const { body } = await studio.request('GET', 'tickets/')
```

```js
// server/index.js
import { AppServer } from '@blacksmith/apps-sdk/server'

new AppServer({
  studioApi: '2026-12',
  tools: [{ name: 'greet', inputSchema: { type: 'object' }, run: ({ name }) => `Hello, ${name}.` }],
  onEvent: (event) => console.log(event.type),
}).listen()
```
