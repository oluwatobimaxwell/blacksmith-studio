/** Which starter an app came from, which decides how its screens are written. */
export type StarterKind = 'react' | 'plain'

const SCREENS: Record<StarterKind, { files: string; how: string; rules: string }> = {
  react: {
    files: 'Each page (`ui/index.html`) loads one script (`ui/main.tsx`), bundled with what it imports.',
    how: '- Screens: `node_modules/@blacksmith/apps-react/README.md`. `ui/main.tsx` and `ui/app.tsx` show the pattern.',
    rules: `- Call Studio only through \`useStudio()\` and its typed hooks, never with \`fetch\`.
- UI comes from \`@blacksmith/apps-ui\` only: Studio's kit and the layout primitives \`Box\`, \`VStack\`, \`HStack\`,
  \`Grid\`. No raw HTML elements for text or layout, and no other UI library.
- \`renderApp\` already wraps the app in React Query, the kit's theme and a router: don't wrap it again.`,
  },
  plain: {
    files: 'Each page (`ui/index.html`) loads its script (`ui/app.js`), bundled with what it imports.',
    how: '- Screens: `ui/app.js` shows the pattern: `StudioScreen.connect()`, then its typed calls.',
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
- \`server/\`: the backend, which answers the app's tools and Studio's events. A tool there needs the same name in
  \`manifest.json\`'s \`adds.tools\`, with a description the agent reads.
- \`skills/\`: Markdown the agent reads for the skills the manifest names.
- Only those four go to Studio. Anything else here is yours and stays here.

## How

${screens.how}
- The backend and Studio's calls: \`node_modules/@blacksmith/apps-sdk/README.md\`. The calls are listed in
  \`node_modules/@blacksmith/apps-sdk/src/api/generated/latest.ts\`.

## Rules

${screens.rules}
- Run \`blacksmith-apps check\` after every change: it checks the app as Studio would on upload.
- A new upload needs a new \`version\` in \`manifest.json\`.
`
}
