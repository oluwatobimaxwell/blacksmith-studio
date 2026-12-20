/** Which starter an app came from, which decides how its screens are written. */
export type StarterKind = 'react' | 'plain'

const SCREENS: Record<StarterKind, { files: string; how: string; layout: string; rules: string }> = {
  react: {
    files: 'Each page (`ui/<surface>/index.html`) loads one script (`main.tsx`), bundled with what it imports.',
    how: '- Screens: `node_modules/@blacksmith/apps-react/README.md`. `ui/tab/` and `ui/components/` show the pattern.',
    layout: `shared/                 types and rules both sides use, one per file, defined once
ui/
  tab/                  one folder per thing the app adds: tab/, an artifact type's editor/ and viewer/, a card
    index.html          the page; loads main.tsx
    main.tsx            renderApp(TabScreen), nothing else
    tab-screen.tsx      composes components, no logic
  components/           one component per file
  hooks/                screen logic: form state, filtering, anything with more than one piece of state
  api/                  one hook per call: to the app's own backend (studio.server) or Studio's (useStudio())
    query-keys.ts       every query's key, in one place
  utils/                small pure helpers: formatting, sorting
server/
  index.ts              wiring only: new AppServer({ routes, tools, onEvent }).listen()
  routes/               one route per file: { method, path, run }; index.ts lists them
  tools/                one agent tool per file; index.ts lists them
  events/               one handler per event the app listens to
  services/             the app's rules, one class per file; the only code that reads or writes storage
  utils/                small pure helpers`,
    rules: `- Call Studio only through \`useStudio()\` and its typed hooks, never with \`fetch\`.
- UI comes from \`@blacksmith/apps-ui\` only: Studio's kit and the layout primitives \`Box\`, \`VStack\`, \`HStack\`,
  \`Grid\`. No raw HTML elements for text or layout, and no other UI library.
- \`renderApp\` already wraps the app in React Query, the kit's theme and a router: don't wrap it again.
- Components render; hooks think. A component holds no data calls and no more than a simple open/closed toggle:
  the rest goes in a hook in \`ui/hooks/\` or \`ui/api/\`.`,
  },
  plain: {
    files: 'Each page (`ui/<surface>/index.html`) loads its script (`main.js`), bundled with what it imports.',
    how: '- Screens: `ui/tab/` shows the pattern: `StudioScreen.connect()`, then its typed calls.',
    layout: `shared/                 rules both sides use, one per file, defined once
ui/
  tab/                  one folder per thing the app adds
    index.html          the page; loads main.js
    main.js             connects to Studio and hands what it reads to the views, nothing else
  views/                one piece of the screen per file
  api/                  one function per call to the app's backend or Studio's
  utils/                small pure helpers
server/
  index.js              wiring only: new AppServer({ routes, tools, onEvent }).listen()
  routes/               one route per file: { method, path, run }; index.js lists them
  tools/                one agent tool per file; index.js lists them
  events/               one handler per event the app listens to
  services/             the app's rules, one class per file; the only code that reads or writes storage
  utils/                small pure helpers`,
    rules: `- Call Studio only through the connected \`StudioScreen\` and its typed calls (\`studio.getTickets()\`), never
  with \`fetch\`.
- This app is plain HTML and JavaScript: keep it so, with no framework.`,
  },
}

/** A new app's `AGENTS.md`: the rules of a Studio app, for the agent that builds it, in a Studio chat or on a
 *  developer's own computer. How the packages work is in their READMEs, which it points to. */
export function agentsGuide(name: string, kind: StarterKind): string {
  const screens = SCREENS[kind]
  return `# ${name}: a Blacksmith Studio app

This folder is one Studio app. Studio shows its screens as tabs, gives its tools to the agent, and runs its backend.

## Files

- \`manifest.json\`: the app's id, version, name, what it adds to Studio (\`adds\`: its tab, tools, composer cards,
  skills) and the permissions it asks for (\`permissions\`). Studio refuses anything the manifest does not declare.
- \`ui/\`: the screens, and the app's logo and screenshots. ${screens.files} No scripts from other sites.
  A page's path in \`manifest.json\` names its folder: \`adds.tab.ui\` is \`ui/tab/index.html\`.
- \`server/\`: the backend, which answers the app's tools and Studio's events. A tool there needs the same name in
  \`manifest.json\`'s \`adds.tools\`, with a description the agent reads.
- \`skills/\`: Markdown the agent reads for the skills the manifest names.
- Only those four go to Studio, each bundled with what it imports, so \`shared/\` goes with the code that uses it.
  Anything else here is yours and stays here.

## Layout

Keep this layout as the app grows: never put a second screen, route or tool in a file that has one. Folders with
nothing in them yet are left out; make one when its first file comes.

\`\`\`
${screens.layout}
\`\`\`

## How

${screens.how}
- The backend and Studio's calls: \`node_modules/@blacksmith/apps-sdk/README.md\`. The calls are listed in
  \`node_modules/@blacksmith/apps-sdk/src/api/generated/latest.ts\`.

## Rules

- One of each per file: one component, hook, route, tool, event handler or class. Name the file after it, in
  kebab-case: \`note-list.tsx\` holds \`NoteList\`.
- Each layer does one job. On the server, routes and tools read the request and answer it; the rules are in
  \`services/\`. A route never reads storage itself.
- Defined once: a shape or rule both sides need lives in \`shared/\`; a helper used in two places moves to \`utils/\`.
- Keep files short: past about 300 lines, split the file by what its parts do.
${screens.rules}
- Run \`blacksmith-apps check\` after every change: it checks the app as Studio would on upload.
- A new upload needs a new \`version\` in \`manifest.json\`.
`
}
