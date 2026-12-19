/** A new app's backend, the same in JavaScript and TypeScript: one tool, `greet`, for the agent. */
export function starterServer(): string {
  return `import { AppServer } from '@blacksmith/apps-sdk/server'

new AppServer({
  tools: [
    {
      name: 'greet',
      inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
      run: ({ name }) => \`Hello, \${String(name)}.\`,
    },
  ],
}).listen()
`
}
