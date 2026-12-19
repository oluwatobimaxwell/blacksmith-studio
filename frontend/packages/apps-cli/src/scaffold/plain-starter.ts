import { starterManifest } from './starter-manifest.js'
import { starterPackage } from './starter-package.js'
import { starterServer } from './starter-server.js'
import { agentsGuide } from './agents-guide.js'
import { STARTER_GITIGNORE } from './starter-gitignore.js'

/** `init --plain`: a new app in plain HTML and JavaScript, with no framework. */
export class PlainStarter {
  static files(id: string, name: string): Record<string, string> {
    return {
      'manifest.json': starterManifest(id, name, 'server/index.js'),
      'package.json': starterPackage(id, { '@blacksmith/apps-sdk': '^0.1.0' }),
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
const tickets = await studio.getTickets()
document.getElementById('status').textContent = \`This project has \${tickets.count} tickets.\`
`,
      'server/index.js': starterServer(),
      'AGENTS.md': agentsGuide(name, 'plain'),
      '.gitignore': STARTER_GITIGNORE,
    }
  }
}
