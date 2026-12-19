/** A new app's files: a tab that greets its project, and a backend with one tool for the agent. */
export class StarterFiles {
  static of(id: string, name: string): Record<string, string> {
    return {
      'manifest.json': `${JSON.stringify(
        {
          id,
          version: '0.1.0',
          studioApi: '2026-12',
          name,
          description: `${name} opens as a tab in Studio.`,
          group: { label: name, hint: 'Opens in its own tab', section: 'Work', icon: 'code' },
          shows: { in: ['chat', 'session', 'task'] },
          adds: { tab: { ui: 'ui/index.html' }, tools: [{ name: 'greet', description: 'Greets someone by name.' }] },
          permissions: { required: [{ scope: 'tickets:read', reason: "To count the project's tickets." }] },
          server: { runtime: 'node22', entry: 'server/index.js' },
        },
        null,
        2,
      )}\n`,
      'ui/index.html': `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
  </head>
  <body>
    <h1>${name}</h1>
    <p id="status">Waiting for Studio…</p>
    <script type="module" src="app.js"></script>
  </body>
</html>
`,
      'ui/app.js': `import { StudioScreen } from '@blacksmith/apps-sdk/screen'

const studio = await StudioScreen.connect()
const { body } = await studio.request('GET', 'tickets/')
document.getElementById('status').textContent = \`This project has \${body.count} tickets.\`
`,
      'server/index.js': `import { AppServer } from '@blacksmith/apps-sdk/server'

new AppServer({
  studioApi: '2026-12',
  tools: [
    {
      name: 'greet',
      inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
      run: ({ name }) => \`Hello, \${name}.\`,
    },
  ],
}).listen()
`,
      'package.json': `${JSON.stringify(
        {
          name: id.replace(/[^a-z0-9-]/g, '-'),
          private: true,
          type: 'module',
          dependencies: { '@blacksmith/apps-sdk': '^0.1.0' },
        },
        null,
        2,
      )}\n`,
    }
  }
}
